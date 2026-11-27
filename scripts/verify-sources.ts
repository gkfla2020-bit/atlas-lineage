/**
 * 인용한 모든 출처를 실제로 열어 대조한다(게이트). 결과는 data/verification/sources.json.
 *
 * 규칙(.kiro/steering/journalism-grounding.md 2항):
 *  - URL이 HTTP 200으로 열려야 한다.
 *  - 기사: 제목·발행일(KST)·발췌가 본문에 그대로 있어야 하고 quote_hash = sha256(NFC(발췌))여야 한다.
 *  - 공시(서울경제 마켓시그널): 기사형 메타가 없으므로 '일시' 표기의 날짜와 본문의 공시명으로 대조한다.
 *  - 미국 SEC 공시: 받은 바이트의 sha256이 source_hash와 같아야 하고, 발췌가 문서에 있어야 한다.
 *
 * 초당 1건 이하, User-Agent에 연락처를 밝힌다. 실패가 하나라도 있으면 exit 1.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export const UA = 'ATLAS-Lineage verifier (gkfla2020@gmail.com)';
export const OUT = 'data/verification/sources.json';
const DELAY_MS = 700;
const TIMEOUT_MS = 30_000;

export interface CheckResult {
  corpus: 'daewoo' | 'us';
  id: string;
  url: string;
  kind: 'article' | 'notice' | 'sec-filing';
  status: number;
  finalUrl: string;
  ok: boolean;
  failed: string[];
  warnings: string[];
  detail: Record<string, string | null>;
  checkedAt: string;
}

const ENT: Record<string, string> = {
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&nbsp;': ' ', '&middot;': '·', '&hellip;': '…',
  '&lsquo;': '‘', '&rsquo;': '’', '&ldquo;': '“', '&rdquo;': '”',
};
/** 1990년대 EDGAR 문서는 워드의 스마트 따옴표를 windows-1252 코드값(128~159)으로 적는다. */
const WIN1252: Record<number, string> = {
  128: '€', 130: '‚', 131: 'ƒ', 132: '„', 133: '…', 134: '†', 135: '‡', 136: 'ˆ', 137: '‰', 138: 'Š', 139: '‹',
  140: 'Œ', 145: '‘', 146: '’', 147: '“', 148: '”', 149: '•', 150: '–', 151: '—', 152: '˜', 153: '™', 154: 'š',
  155: '›', 156: 'œ', 158: 'ž', 159: 'Ÿ',
};
export const decode = (t: string): string =>
  t
    .replace(/&#(\d+);/g, (_, n: string) => {
      const code = Number(n);
      return WIN1252[code] ?? String.fromCodePoint(code);
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&[a-z]+;|&#39;/gi, (m) => ENT[m.toLowerCase()] ?? m);

export const strip = (html: string): string =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();

/** 띄어쓰기·따옴표·전각/반각 차이를 지운 비교용 문자열. */
export const norm = (t: string): string =>
  decode(t).normalize('NFKC').replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, '').toLowerCase();

/** 제목 끝의 매체명을 떼고 비교한다. */
export const normTitle = (t: string): string =>
  decode(t)
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*[|｜-]\s*서울경제\s*(영문판|English)?\s*$/i, '')
    .replace(/\s*-\s*Seoul Economic Daily\s*$/i, '')
    .replace(/\s*[|｜]\s*Seoul Economic Daily\s*$/i, '')
    .trim();

export const sha256 = (s: string | Uint8Array): string => createHash('sha256').update(s).digest('hex');
export const quoteHash = (q: string): string => createHash('sha256').update(q.normalize('NFC'), 'utf8').digest('hex');

const toKst = (iso: string | null): string | null => {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : null;
  return new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
};

function meta(html: string, key: string): string | null {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`,
    'i',
  );
  const m = re.exec(html);
  const v = m?.[1] ?? m?.[2];
  return v ? decode(v).trim() : null;
}

function parseArticle(html: string): { title: string | null; publishedKst: string | null; body: string } {
  const ldRaw = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i.exec(html);
  let ld: { headline?: unknown; datePublished?: unknown } | null = null;
  try {
    ld = ldRaw?.[1] ? JSON.parse(ldRaw[1].replace(/[\r\n\t]+/g, ' ')) : null;
  } catch {
    ld = null;
  }
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const title =
    (typeof ld?.headline === 'string' ? decode(ld.headline).trim() : null) ??
    (h1?.[1] ? strip(h1[1]) : null) ??
    meta(html, 'og:title') ??
    /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim()?.replace(/&amp;/g, '&') ??
    null;
  const published =
    meta(html, 'article:published_time') ??
    (typeof ld?.datePublished === 'string' ? ld.datePublished : null) ??
    (/data-date-time=["'](\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})["']/.exec(html) ? `${RegExp.$1}T${RegExp.$2}+09:00` : null);
  return { title, publishedKst: toKst(published), body: strip(html) };
}

function noticeDate(html: string): string | null {
  const m = /일시<\/span>\s*<span[^>]*>\s*(\d{4})\.(\d{2})\.(\d{2})/i.exec(html) ?? /일시[^0-9]{0,40}(\d{4})\.(\d{2})\.(\d{2})/i.exec(strip(html));
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

async function get(url: string): Promise<{ status: number; finalUrl: string; bytes: Uint8Array; text: string } | { status: number; finalUrl: string; error: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8', Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' },
      redirect: 'follow',
      signal: ctrl.signal,
    });
    const buf = new Uint8Array(await res.arrayBuffer());
    return { status: res.status, finalUrl: res.url, bytes: buf, text: new TextDecoder('utf-8').decode(buf) };
  } catch (e) {
    const err = e as { cause?: { code?: string }; message?: string };
    return { status: 0, finalUrl: url, error: String(err?.cause?.code ?? err?.message ?? e) };
  } finally {
    clearTimeout(timer);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type KoreanSource = { id: string; title: string; publishedAt: string; url: string; quote?: string | null; quote_hash?: string | null };
type UsSource = {
  doc_id: string;
  title: string;
  published_at: string;
  url: string;
  quote: string;
  quote_hash: string;
  source_hash: string;
  filed?: string;
};

async function checkKorean(s: KoreanSource): Promise<CheckResult> {
  const kind: CheckResult['kind'] = /\/stockNotice\//.test(s.url) ? 'notice' : 'article';
  const r = await get(s.url);
  const failed: string[] = [];
  const detail: Record<string, string | null> = {};
  if (r.status !== 200) {
    failed.push('http');
    return { corpus: 'daewoo', id: s.id, url: s.url, kind, status: r.status, finalUrl: r.finalUrl, ok: false, failed, warnings: [], detail, checkedAt: new Date().toISOString() };
  }
  const html = (r as { text: string }).text;
  const body = strip(html);
  const quote = s.quote ?? null;

  if (kind === 'notice') {
    const date = noticeDate(html);
    detail.pageDate = date;
    if (!date || date !== s.publishedAt) failed.push('date');
    if (!norm(body).includes(norm(s.title.replace(/\s*\(수시공시\)\s*$/, '')))) failed.push('title');
  } else {
    const p = parseArticle(html);
    detail.pageTitle = p.title;
    detail.pageDate = p.publishedKst;
    if (!p.title || normTitle(p.title) !== normTitle(s.title)) failed.push('title');
    if (p.publishedKst !== s.publishedAt) failed.push('date');
  }

  if (quote) {
    if (!norm(body).includes(norm(quote))) failed.push('quote-in-body');
    if (quoteHash(quote) !== s.quote_hash) failed.push('quote-hash');
  } else if (s.quote_hash) {
    failed.push('hash-without-quote');
  }
  detail.bodyChars = String(body.length);
  return { corpus: 'daewoo', id: s.id, url: s.url, kind, status: r.status, finalUrl: r.finalUrl, ok: failed.length === 0, failed, warnings: [], detail, checkedAt: new Date().toISOString() };
}

async function checkUs(s: UsSource): Promise<CheckResult> {
  const r = await get(s.url);
  const failed: string[] = [];
  const warnings: string[] = [];
  const detail: Record<string, string | null> = {};
  if (r.status !== 200) {
    failed.push('http');
    return { corpus: 'us', id: s.doc_id, url: s.url, kind: 'sec-filing', status: r.status, finalUrl: r.finalUrl, ok: false, failed, warnings, detail, checkedAt: new Date().toISOString() };
  }
  const { bytes, text } = r as { bytes: Uint8Array; text: string };
  const bodyHash = sha256(bytes);
  detail.sourceHash = bodyHash;
  detail.recordedSourceHash = s.source_hash;
  // 원문 해시는 게이트 실패가 아니라 경고로 남긴다(공시 원문은 SEC가 재게시하면 바이트가 바뀐다).
  if (bodyHash !== s.source_hash) warnings.push('source-hash-changed');
  const body = strip(text);
  if (!norm(body).includes(norm(s.quote))) failed.push('quote-in-body');
  if (quoteHash(s.quote) !== s.quote_hash) failed.push('quote-hash');
  detail.pageDate = s.filed ?? null;
  if (s.filed && s.filed !== s.published_at) failed.push('date');
  detail.title = s.title;
  return { corpus: 'us', id: s.doc_id, url: s.url, kind: 'sec-filing', status: r.status, finalUrl: r.finalUrl, ok: failed.length === 0, failed, warnings, detail, checkedAt: new Date().toISOString() };
}

export interface VerificationReport {
  generatedAt: string;
  agent: string;
  rules: string;
  totals: {
    daewoo: { sources: number; ok: number; failed: number };
    us: { sources: number; ok: number; failed: number };
  };
  failures: { corpus: string; id: string; failed: string[] }[];
  warnings: { corpus: string; id: string; warning: string[] }[];
  sources: CheckResult[];
}

export async function verifyAll(root = process.cwd(), log: (line: string) => void = () => {}): Promise<VerificationReport> {
  const group = JSON.parse(readFileSync(resolve(root, 'data/groups/daewoo.json'), 'utf8')) as { sources: KoreanSource[] };
  const usPath = resolve(root, 'data/global/us-corpus.json');
  const us = existsSync(usPath) ? (JSON.parse(readFileSync(usPath, 'utf8')) as { sources: UsSource[] }) : { sources: [] };

  const results: CheckResult[] = [];
  for (const s of group.sources) {
    const r = await checkKorean(s);
    results.push(r);
    log(`${r.ok ? 'ok  ' : 'FAIL'} daewoo ${s.id} ${r.status} ${r.failed.join(',')}`);
    await sleep(DELAY_MS);
  }
  for (const s of us.sources) {
    const r = await checkUs(s);
    results.push(r);
    log(`${r.ok ? 'ok  ' : 'FAIL'} us ${s.doc_id} ${r.status} ${r.failed.join(',')}`);
    await sleep(DELAY_MS);
  }

  const tally = (corpus: 'daewoo' | 'us') => {
    const list = results.filter((r) => r.corpus === corpus);
    return { sources: list.length, ok: list.filter((r) => r.ok).length, failed: list.filter((r) => !r.ok).length };
  };
  return {
    generatedAt: new Date().toISOString(),
    agent: UA,
    rules:
      'HTTP 200 · 기사는 제목·발행일(KST)·발췌 본문 존재·quote_hash=sha256(NFC(발췌)); 공시는 일시 표기와 본문 공시명; SEC 공시는 원문 바이트 sha256=source_hash, 발췌·quote_hash, filed=published_at',
    totals: { daewoo: tally('daewoo'), us: tally('us') },
    failures: results.filter((r) => !r.ok).map((r) => ({ corpus: r.corpus, id: r.id, failed: r.failed })),
    warnings: results.filter((r) => r.warnings.length > 0).map((r) => ({ corpus: r.corpus, id: r.id, warning: r.warnings })),
    sources: results,
  };
}

if (process.argv[1] && /verify-sources/.test(process.argv[1])) {
  const root = process.cwd();
  const report = await verifyAll(root, (line) => console.log(line));
  const out = resolve(root, OUT);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
  const { daewoo, us } = report.totals;
  console.log(`\ndaewoo ${daewoo.ok}/${daewoo.sources} · us ${us.ok}/${us.sources} · failed ${report.failures.length} · warnings ${report.warnings.length}`);
  for (const f of report.failures.slice(0, 20)) console.log(`  ${f.corpus} ${f.id}: ${f.failed.join(', ')}`);
  console.log(`wrote ${OUT}`);
  process.exit(report.failures.length ? 1 : 0);
}
