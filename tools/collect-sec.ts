/**
 * SEC EDGAR 1차 공시 수집 도구(미국 비교 코퍼스용). 부국장님 승인(2026-11-23) 범위 10개사.
 *
 * 접근 규칙(docs/source-access-check.md):
 * - 이름·연락처를 밝힌 User-Agent, 요청은 초당 1회 이하(SEC 한도는 초당 10회).
 * - 받은 문서는 저장소가 무시하는 .cache/sec/에만 둔다. 공시 전문은 커밋하지 않는다.
 * - 저장소에는 200자 이내 발췌, 발췌 해시, 원문 해시(받은 바이트의 sha256)만 들어간다.
 *
 * 사용법:
 *   npx tsx tools/collect-sec.ts list <cik> [form정규식] [시작연도] [끝연도]
 *   npx tsx tools/collect-sec.ts fetch <cik> <accession> [문서파일명]
 *   npx tsx tools/collect-sec.ts grep <cik> <accession> <정규식> [최대개수]
 *   npx tsx tools/collect-sec.ts seal            # us-corpus.json의 발췌를 원문과 대조하고 해시를 채운다
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/**
 * SEC는 연락처가 든 User-Agent를 요구한다. 연락처는 코드에 두지 않고 환경변수로 받는다(2026-11-30, 부국장님 결정:
 * 파일의 개인 메일 삭제). 예: SEC_USER_AGENT='ATLAS-Lineage <연락처 메일>' (.env.local, git 무시).
 */
export const UA = process.env.SEC_USER_AGENT?.trim() ?? '';
function requireUa(): string {
  if (!/@/.test(UA)) throw new Error('Set SEC_USER_AGENT to "ATLAS-Lineage <contact e-mail>" before fetching from SEC (cache-only commands do not need it).');
  return UA;
}
const CACHE = resolve(process.cwd(), '.cache/sec');
const CORPUS = resolve(process.cwd(), 'data/global/us-corpus.json');
const MIN_GAP_MS = 1100;
let lastReq = 0;

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
export const quoteHash = (q: string) => createHash('sha256').update(q.normalize('NFC'), 'utf8').digest('hex');
export const pad10 = (cik: string | number) => String(cik).replace(/\D/g, '').padStart(10, '0');
export const noDash = (acc: string) => acc.replace(/-/g, '');

async function get(url: string, cacheFile: string): Promise<{ body: Buffer; fetchedAt: string; fromCache: boolean }> {
  const meta = cacheFile + '.meta.json';
  if (existsSync(cacheFile) && existsSync(meta)) {
    return { body: readFileSync(cacheFile), fetchedAt: JSON.parse(readFileSync(meta, 'utf8')).fetchedAt, fromCache: true };
  }
  const wait = lastReq + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastReq = Date.now();
  const res = await fetch(url, { headers: { 'User-Agent': requireUa(), 'Accept-Encoding': 'gzip, deflate' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const body = Buffer.from(await res.arrayBuffer());
  mkdirSync(dirname(cacheFile), { recursive: true });
  writeFileSync(cacheFile, body);
  const fetchedAt = new Date().toISOString();
  writeFileSync(meta, JSON.stringify({ url, fetchedAt, sha256: sha(body), bytes: body.length }, null, 2));
  return { body, fetchedAt, fromCache: false };
}

interface Filing {
  accession: string;
  form: string;
  filed: string;
  report: string;
  primary: string;
}

export async function filings(cik: string): Promise<{ name: string; formerNames: string[]; tickers: string[]; list: Filing[] }> {
  const c = pad10(cik);
  const { body } = await get(`https://data.sec.gov/submissions/CIK${c}.json`, join(CACHE, c, 'submissions.json'));
  const j = JSON.parse(body.toString('utf8'));
  const tables = [j.filings.recent];
  for (const f of j.filings.files ?? []) {
    const { body: b } = await get(`https://data.sec.gov/submissions/${f.name}`, join(CACHE, c, f.name));
    tables.push(JSON.parse(b.toString('utf8')));
  }
  const list: Filing[] = [];
  for (const t of tables) {
    for (let i = 0; i < t.accessionNumber.length; i++) {
      list.push({ accession: t.accessionNumber[i], form: t.form[i], filed: t.filingDate[i], report: t.reportDate[i] ?? '', primary: t.primaryDocument[i] ?? '' });
    }
  }
  list.sort((a, b) => a.filed.localeCompare(b.filed));
  return { name: j.name, formerNames: (j.formerNames ?? []).map((f: { name: string; from: string; to: string }) => `${f.name} (${f.from?.slice(0, 10)}~${f.to?.slice(0, 10)})`), tickers: j.tickers ?? [], list };
}

/** 문서 URL: 문서 파일명이 있으면 그 파일, 없으면 전체 제출 문서(.txt). */
export function docUrl(cik: string, accession: string, doc?: string) {
  const base = `https://www.sec.gov/Archives/edgar/data/${Number(pad10(cik))}/${noDash(accession)}`;
  return doc ? `${base}/${doc}` : `${base}/${accession}.txt`;
}

export async function fetchDoc(cik: string, accession: string, docIn?: string | null) {
  const doc = docIn || undefined; // 빈 문자열 = 전체 제출 문서(.txt)
  const url = docUrl(cik, accession, doc);
  const file = join(CACHE, pad10(cik), noDash(accession), doc ?? `${accession}.txt`);
  const r = await get(url, file);
  return { url, file, ...r };
}

/** HTML·SGML을 걷어 낸 본문(공백 하나로 모음). 발췌 대조는 이 글자열로 한다. */
/** 새 공시는 UTF-8, 1990년대 공시는 Windows-1252(0x92 = ’ 등)다. UTF-8로 풀리지 않으면 1252로 푼다. */
export function decode(raw: Buffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(raw);
  } catch {
    return new TextDecoder('windows-1252').decode(raw);
  }
}

export function plainText(raw: Buffer): string {
  return decode(raw)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#8217;|&rsquo;|&#x2019;/gi, "'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/gi, '"')
    .replace(/&#821[12];|&mdash;|&ndash;/gi, '-')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    // 1990~2000년대 HTML은 Windows-1252 번호를 그대로 쓴다(&#146; = ’ 등).
    .replace(/&#14[56];|&#x9[12];/gi, "'")
    .replace(/&#14[78];|&#x9[34];/gi, '"')
    .replace(/&#15[01];|&#x9[67];/gi, '-')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/[\u0091\u0092]/g, "'")
    .replace(/[\u0093\u0094]/g, '"')
    .replace(/[\u0096\u0097]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export const norm = (s: string) => s.normalize('NFC').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();

// ---------------------------------------------------------------- seal

interface CorpusSource {
  doc_id: string;
  cik: string;
  accession: string;
  document?: string | null;
  url: string | null;
  quote: string | null;
  quote_hash: string | null;
  source_hash: string | null;
  retrieved_at: string | null;
  verified: boolean;
  access: string;
  access_note: string | null;
  [k: string]: unknown;
}

export async function seal(): Promise<{ checked: number; found: number; missing: string[] }> {
  const corpus = JSON.parse(readFileSync(CORPUS, 'utf8'));
  const missing: string[] = [];
  let found = 0;
  for (const s of corpus.sources as CorpusSource[]) {
    const d = await fetchDoc(s.cik, s.accession, s.document ?? undefined);
    s.url = d.url;
    s.retrieved_at = d.fetchedAt.slice(0, 10);
    s.retrieved_basis = 'sec-fetch';
    s.source_hash = sha(d.body);
    s.access = 'opened';
    if (s.quote) {
      s.quote = norm(s.quote);
      if ([...s.quote].length > 200) throw new Error(`${s.doc_id}: quote over 200 chars`);
      const ok = plainText(d.body).includes(s.quote);
      s.quote_hash = quoteHash(s.quote);
      s.verified = ok;
      s.access_note = ok ? null : '발췌를 원문에서 찾지 못함';
      if (ok) found++;
      else missing.push(s.doc_id);
    } else {
      s.quote_hash = null;
      s.verified = false;
      s.access_note = '발췌 없음';
      missing.push(s.doc_id);
    }
  }
  const byId = new Map((corpus.sources as CorpusSource[]).map((s) => [s.doc_id, s]));
  for (const c of corpus.companies) {
    for (const e of c.events) {
      // 상대 회사 이름은 인용한 공시 본문에 실제로 있어야 한다.
      // 옮겨 간 사업 이름(subject)도 마찬가지다.
      for (const [field, name] of [['counterparty', e.counterparty], ['subject', e.subject]] as const) {
        if (!name) continue;
        const texts = await Promise.all(
          e.sources.map(async (r: { doc_id: string }) => {
            const s = byId.get(r.doc_id)!;
            return plainText((await fetchDoc(s.cik, s.accession, s.document ?? undefined)).body);
          }),
        );
        if (!texts.some((t) => t.includes(name))) missing.push(`${e.id}: ${field} "${name}" not in cited filing`);
      }
      e.sources = e.sources.map((r: { doc_id: string }) => {
        const s = byId.get(r.doc_id);
        if (!s) throw new Error(`${e.id}: unknown doc ${r.doc_id}`);
        return { doc_id: s.doc_id, url: s.url, retrieved_at: s.retrieved_at, quote: s.quote, quote_hash: s.quote_hash };
      });
      e.verified = e.sources.some((r: { doc_id: string }) => byId.get(r.doc_id)?.verified);
    }
  }
  writeFileSync(CORPUS, JSON.stringify(corpus, null, 2) + '\n');
  return { checked: corpus.sources.length, found, missing };
}

// ---------------------------------------------------------------- CLI

async function main() {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'list') {
    const [cik, formRe = '^(10-K|10-K405|8-K)$', from = '1997', to = '2099'] = a;
    const f = await filings(cik!);
    console.log(`${f.name}  CIK ${pad10(cik!)}  tickers ${f.tickers.join(',') || '-'}`);
    if (f.formerNames.length) console.log(`former: ${f.formerNames.join(' | ')}`);
    const re = new RegExp(formRe, 'i');
    for (const x of f.list) if (re.test(x.form) && x.filed.slice(0, 4) >= from && x.filed.slice(0, 4) <= to) console.log(`${x.filed}  ${x.form.padEnd(8)} ${x.accession}  report ${x.report || '-'}  ${x.primary}`);
  } else if (cmd === 'fetch') {
    const [cik, acc, doc] = a;
    const d = await fetchDoc(cik!, acc!, doc);
    console.log(`${d.fromCache ? 'cache' : 'fetched'} ${d.url} ${d.body.length} bytes sha256 ${sha(d.body).slice(0, 16)}…`);
  } else if (cmd === 'grep') {
    const [cik, acc, pattern, max = '8', doc] = a;
    const d = await fetchDoc(cik!, acc!, doc);
    const text = plainText(d.body);
    const re = new RegExp(pattern!, 'gi');
    let n = 0;
    for (let m = re.exec(text); m && n < Number(max); m = re.exec(text)) {
      const start = Math.max(0, m.index - 220);
      const end = Math.min(text.length, m.index + 220);
      console.log(`--- @${m.index}\n${text.slice(start, end)}`);
      n++;
    }
    if (!n) console.log('(no match)');
  } else if (cmd === 'seal') {
    const r = await seal();
    console.log(`seal: ${r.checked} sources, quote found in original ${r.found}, missing ${r.missing.length}${r.missing.length ? ': ' + r.missing.join(', ') : ''}`);
  } else {
    console.log('usage: list|fetch|grep|seal (see file header)');
  }
}

if (process.argv[1] && /collect-sec/.test(process.argv[1])) {
  main().catch((e) => {
    console.error(String(e?.message ?? e));
    process.exit(1);
  });
}
