/**
 * 데이터 검증(훅 validate-lineage-json이 부른다).
 * 공개 데이터는 항상, 비공개 데이터는 ATLAS_PRIVATE_DIR이 있을 때만 검사한다.
 * 비공개 결과는 건수와 규칙 이름만 출력하고 내용·ID는 출력하지 않는다.
 *
 * 규칙: 사건마다 출처 1개 이상 · 필수 필드 · verified 불리언 · 발췌 200자 이하 ·
 * quote_hash = sha256(NFC(quote)) · doc_id 참조 · 600자 넘는 문자열 금지(원문 전문 방지) ·
 * 사건 유형은 상위 축 매핑표에 있어야 함 · 날짜 교차확인 메모에 원문 인용 금지.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { axisOf, duplicateTypes } from '../lib/lineage/event-axes';

export const QUOTE_MAX = 200;
export const STRING_MAX = 600;
const sha = (s: string) => createHash('sha256').update(s.normalize('NFC'), 'utf8').digest('hex');

export interface Issue {
  rule: string;
  at: string;
}
export interface Stats {
  events: number;
  verified: number;
  unverified: number;
  reviewed: number;
  sources: number;
  withQuote: number;
}

type Obj = Record<string, unknown>;
const REF_KEYS = ['doc_id', 'url', 'retrieved_at', 'quote', 'quote_hash'] as const;

function walkStrings(v: unknown, path: string, out: Issue[]) {
  if (typeof v === 'string') {
    if ([...v].length > STRING_MAX) out.push({ rule: 'string-too-long', at: path });
  } else if (Array.isArray(v)) v.forEach((x, i) => walkStrings(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walkStrings(x, `${path}.${k}`, out);
}

function checkQuote(q: unknown, h: unknown, at: string, out: Issue[]) {
  if (q === null || q === undefined) {
    if (h !== null && h !== undefined) out.push({ rule: 'hash-without-quote', at });
    return;
  }
  if (typeof q !== 'string') return void out.push({ rule: 'quote-type', at });
  if ([...q].length > QUOTE_MAX) out.push({ rule: 'quote-over-200', at });
  if (h !== sha(q)) out.push({ rule: 'quote-hash-mismatch', at });
}

/** 사건 목록과 출처 ID 집합으로 공통 규칙을 검사한다. */
export function checkEvents(events: Obj[], docIds: Set<string>, label: string): { issues: Issue[]; stats: Stats } {
  const issues: Issue[] = [];
  let verified = 0;
  events.forEach((e, i) => {
    const at = `${label}.events[${i}]`;
    for (const k of ['id', 'date', 'type'] as const) if (typeof e[k] !== 'string' || !e[k]) issues.push({ rule: `missing-${k}`, at });
    if (typeof e.verified !== 'boolean') issues.push({ rule: 'missing-verified', at });
    else if (e.verified) verified++;
    const src = e.sources;
    if (!Array.isArray(src) || src.length === 0) return void issues.push({ rule: 'no-sources', at });
    src.forEach((s: Obj, j: number) => {
      const sat = `${at}.sources[${j}]`;
      for (const k of REF_KEYS) if (!(k in s)) issues.push({ rule: `missing-${k}`, at: sat });
      if (typeof s.doc_id !== 'string' || !docIds.has(s.doc_id)) issues.push({ rule: 'broken-doc-ref', at: sat });
      checkQuote(s.quote, s.quote_hash, sat, issues);
    });
  });
  return { issues, stats: { events: events.length, verified, unverified: events.length - verified, reviewed: 0, sources: docIds.size, withQuote: 0 } };
}

export function validatePublic(group: Obj): { issues: Issue[]; stats: Stats } {
  const sources = (group.sources as Obj[]) ?? [];
  const ids = new Set(sources.map((s) => String(s.id)));
  const r = checkEvents((group.events as Obj[]) ?? [], ids, 'public');
  sources.forEach((s, i) => {
    const at = `public.sources[${i}]`;
    if (typeof s.retrieved_at !== 'string') r.issues.push({ rule: 'missing-retrieved_at', at });
    checkQuote(s.quote, s.quote_hash, at, r.issues);
  });
  // 타 매체 기사(통신사 전재 포함)는 발췌 없이 우리 문장만(2026-11-23 08:55 결정, 2026-11-25 병합 때 검사 추가).
  const wire = new Set(sources.filter((s) => s.wire).map((s) => String(s.id)));
  const citations = (e: Obj) => [e.sourceArticle, ...((e.additionalSources as unknown[]) ?? [])] as Obj[];
  const english = new Set(sources.filter((s) => s.lang === 'en').map((s) => String(s.id)));
  ((group.events as Obj[]) ?? []).forEach((e, i) => {
    citations(e).forEach((c, j) => {
      if (!c) return;
      const at = `public.events[${i}].citations[${j}]`;
      // 영어 발췌는 30단어 이하(journalism-grounding 규칙 1). 한국어 200자는 위 quote 검사가 본다.
      if (typeof c.excerpt === 'string' && english.has(String(c.source)) && wordCount(c.excerpt) > ENGLISH_WORD_MAX) r.issues.push({ rule: 'quote-over-30-words', at });
      if (!wire.has(String(c.source))) return;
      if (c.excerpt) r.issues.push({ rule: 'wire-excerpt', at });
      const ws = c.wireSummary as Obj | undefined;
      if (!ws || typeof ws.en !== 'string' || !ws.en || typeof ws.ko !== 'string' || !ws.ko) r.issues.push({ rule: 'wire-without-our-sentence', at });
    });
  });
  for (const s of sources) if (wire.has(String(s.id)) && s.quote) r.issues.push({ rule: 'wire-excerpt', at: `public.sources[${String(s.id)}]` });
  ((group.events as Obj[]) ?? []).forEach((e, i) => {
    // 사건 유형은 상위 축 매핑표(data/schema/event-types.json, 초안)에 있어야 한다.
    if (typeof e.type === 'string' && !axisOf('daewoo', e.type)) r.issues.push({ rule: 'event-type-unmapped', at: `public.events[${i}]` });
    // 날짜 교차확인(crossChecks)은 인정 출처가 아니다. 메모는 우리 문장(영어)만, 원문 인용 금지.
    ((e.crossChecks as Obj[]) ?? []).forEach((c, j) => {
      if (typeof c.note === 'string' && looksQuoted(c.note)) r.issues.push({ rule: 'crosscheck-quote', at: `public.events[${i}].crossChecks[${j}]` });
    });
  });
  for (const t of duplicateTypes()) r.issues.push({ rule: 'event-type-in-two-axes', at: `schema.${t}` });
  walkStrings(group, 'public', r.issues);
  r.stats.withQuote = sources.filter((s) => s.quote).length;
  return r;
}

export function validatePrivate(a: { events: Obj[]; sources: Obj[]; roster: Obj }): { issues: Issue[]; stats: Stats } {
  const ids = new Set(a.sources.map((s) => String(s.doc_id)));
  const r = checkEvents(a.events, ids, 'private');
  a.sources.forEach((s, i) => {
    const at = `private.sources[${i}]`;
    if (typeof s.verified !== 'boolean') r.issues.push({ rule: 'missing-verified', at });
    checkQuote(s.quote, s.quote_hash, at, r.issues);
  });
  const rows = ((a.roster?.rows as Obj[]) ?? []);
  rows.forEach((row, i) => {
    for (const id of (row.membership_sources as string[]) ?? []) if (!ids.has(id)) r.issues.push({ rule: 'broken-doc-ref', at: `private.roster.rows[${i}]` });
  });
  walkStrings(a, 'private', r.issues);
  r.stats.withQuote = a.sources.filter((s) => s.quote).length;
  return r;
}

/** 공시에 적힌 인원 글자('27,055', '2.1 million')를 숫자로. */
export function headcountValue(text: string): number {
  const m = /^([\d,.]+)( million)?$/.exec(text.trim());
  if (!m) return NaN;
  const n = Number(m[1]!.replace(/,/g, ''));
  return m[2] ? Math.round(n * 1_000_000) : n;
}

/** 영어 발췌 한도(서울경제 기사·공식 기록, journalism-grounding 규칙 1). 단어 = 공백으로 나눈 조각. */
export const ENGLISH_WORD_MAX = 30;
export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** 메모에 원문을 옮겨 적은 흔적: 한글, 큰따옴표·꺾쇠 따옴표, 단어 경계의 작은따옴표(KDB's 같은 소유격은 제외). */
export const looksQuoted = (s: string) => /[\uAC00-\uD7A3]|["“”‘’]|(^|\s)'|'(\s|[.,;:)]|$)/.test(s);

/** 매출 단위. ''는 공시가 숫자를 끝까지 적은 경우('$137,634,000,000'). */
export const REVENUE_UNIT: Record<string, number> = { '': 1, thousand: 1e3, million: 1e6, billion: 1e9 };

/** 공시에 적힌 매출 글자('5,941' + 'million')를 달러 금액으로. */
export function revenueValue(text: string, unit: string): number {
  if (!/^[\d,]+(\.\d+)?$/.test(text.trim()) || !(unit in REVENUE_UNIT)) return NaN;
  return Math.round(Number(text.replace(/,/g, '')) * REVENUE_UNIT[unit]!);
}

/**
 * 미국 비교 코퍼스(data/global/us-corpus.json) 검사.
 * 공통 규칙 + 회사마다 FY1998 기준 공시, 원문 해시(64자), 해체군은 Chapter 11 공시 또는 gap.
 */
export function validateGlobal(c: Obj): { issues: Issue[]; stats: Stats & { companies: number } } {
  const sources = (c.sources as Obj[]) ?? [];
  const byId = new Map(sources.map((x) => [String(x.doc_id), x]));
  const companies = (c.companies as Obj[]) ?? [];
  const events = companies.flatMap((co) => ((co.events as Obj[]) ?? []));
  const r = checkEvents(events, new Set(byId.keys()), 'global');
  sources.forEach((x, i) => {
    const at = `global.sources[${i}]`;
    checkQuote(x.quote, x.quote_hash, at, r.issues);
    // SEC 공시 = 공식 기록(2026-11-25 인정). 영어 발췌는 30단어 이하(journalism-grounding 규칙 1).
    if (typeof x.quote === 'string' && wordCount(x.quote) > ENGLISH_WORD_MAX) r.issues.push({ rule: 'quote-over-30-words', at });
    if (!x.quote) r.issues.push({ rule: 'no-quote', at });
    if (typeof x.source_hash !== 'string' || !/^[0-9a-f]{64}$/.test(x.source_hash)) r.issues.push({ rule: 'missing-source-hash', at });
    if (typeof x.retrieved_at !== 'string') r.issues.push({ rule: 'missing-retrieved_at', at });
    if (x.verified !== true) r.issues.push({ rule: 'quote-not-found-in-filing', at });
  });
  companies.forEach((co, i) => {
    const at = `global.companies[${i}]`;
    const evs = (co.events as Obj[]) ?? [];
    if (!evs.length) r.issues.push({ rule: 'no-events', at });
    const base = evs.find((e) => e.type === 'baseline' || (typeof e.id === 'string' && /-1998-/.test(e.id)));
    const baseDoc = base ? byId.get(String(((base.sources as Obj[]) ?? [])[0]?.doc_id)) : undefined;
    const period = String(baseDoc?.period ?? '');
    const annual = /^10-K/.test(String(baseDoc?.form ?? ''));
    // FY1998: 결산일이 1998년. Walmart처럼 1월 결산이면 1999-01까지 1998년으로 본다.
    if (!base || !annual || !(period.startsWith('1998') || period.startsWith('1999-01'))) r.issues.push({ rule: 'no-fy1998-annual-report', at });
    for (const e of evs) {
      if (typeof e.type === 'string' && !axisOf('us', e.type)) r.issues.push({ rule: 'event-type-unmapped', at: `${at}.${e.id}` });
      if (e.layer !== 'entity' && e.layer !== 'business') r.issues.push({ rule: 'missing-layer', at: `${at}.${e.id}` });
      if (typeof e.owner_change !== 'boolean') r.issues.push({ rule: 'missing-owner_change', at: `${at}.${e.id}` });
    }
    // 직원 수: 숫자는 인용 발췌에 그대로 있어야 하고, '약'이면 발췌에 approximately가, 기준일의 해도 발췌에 있어야 한다.
    const prof = (co.profile as Obj | undefined) ?? {};
    ((prof.employees as Obj[]) ?? []).forEach((h, j) => {
      const hat = `${at}.profile.employees[${j}]`;
      const doc = byId.get(String(h.doc_id));
      const quote = String(doc?.quote ?? '');
      if (!doc) r.issues.push({ rule: 'headcount-unknown-doc', at: hat });
      if (!['fy1998', 'latest', 'last_annual'].includes(String(h.kind))) r.issues.push({ rule: 'headcount-bad-kind', at: hat });
      if (typeof h.text !== 'string' || !quote.includes(h.text)) r.issues.push({ rule: 'headcount-not-in-quote', at: hat });
      if (typeof h.n !== 'number' || h.n !== headcountValue(String(h.text))) r.issues.push({ rule: 'headcount-number-mismatch', at: hat });
      if (h.approx === true && !/approximately|about/i.test(quote)) r.issues.push({ rule: 'headcount-approx-not-in-quote', at: hat });
      if (!quote.includes(String(h.as_of ?? '').slice(0, 4))) r.issues.push({ rule: 'headcount-year-not-in-quote', at: hat });
    });
    // 매출: 숫자·단위·공시 용어·기준연도가 모두 발췌 하나 안에 있어야 한다. 반올림·단위 환산 없음.
    ((prof.revenue as Obj[]) ?? []).forEach((v, j) => {
      const vat = `${at}.profile.revenue[${j}]`;
      const doc = byId.get(String(v.doc_id));
      const quote = String(doc?.quote ?? '');
      const unit = String(v.unit ?? '');
      if (!doc) r.issues.push({ rule: 'revenue-unknown-doc', at: vat });
      if (!['fy1998', 'latest', 'last_annual'].includes(String(v.kind))) r.issues.push({ rule: 'revenue-bad-kind', at: vat });
      const unitOk = unit === '' || new RegExp(unit, 'i').test(quote);
      if (typeof v.text !== 'string' || !quote.includes(v.text) || typeof v.term !== 'string' || !quote.includes(v.term) || !(unit in REVENUE_UNIT) || !unitOk)
        r.issues.push({ rule: 'revenue-not-in-quote', at: vat });
      if (typeof v.amount !== 'number' || v.amount !== revenueValue(String(v.text), unit)) r.issues.push({ rule: 'revenue-amount-mismatch', at: vat });
      if (!quote.includes(String(v.as_of ?? '').slice(0, 4))) r.issues.push({ rule: 'revenue-year-not-in-quote', at: vat });
    });
    const owners = evs.filter((e) => e.owner_change === true).length;
    if (co.owner_changes !== owners) r.issues.push({ rule: 'owner-count-mismatch', at });
    if (co.cohort === 'failed' && !evs.some((e) => e.type === 'chapter11') && !((co.gaps as string[]) ?? []).length) r.issues.push({ rule: 'failed-without-chapter11-or-gap', at });
    if (!['alive', 'merged', 'sold', 'liquidated', 'unknown'].includes(String(co.fate))) r.issues.push({ rule: 'bad-fate', at });
  });
  walkStrings(c, 'global', r.issues);
  r.stats.withQuote = sources.filter((x) => x.quote).length;
  return { issues: r.issues, stats: { ...r.stats, companies: companies.length } };
}

function loadPrivate(dir: string) {
  const f = (n: string) => JSON.parse(readFileSync(join(dir, 'data', n), 'utf8'));
  return { roster: f('roster-ftc-1998-04.json'), events: f('events.json'), sources: f('sources.json'), report: f('import-report.json') };
}

if (process.argv[1] && /validate-data/.test(process.argv[1])) {
  let failed = false;
  const group = JSON.parse(readFileSync(resolve(process.cwd(), 'data/groups/daewoo.json'), 'utf8'));
  const pub = validatePublic(group);
  const s = pub.stats;
  console.log(`public: events ${s.events} (verified ${s.verified}, unverified ${s.unverified}, reviewed ${s.reviewed}), sources ${s.sources} (quote ${s.withQuote}), issues ${pub.issues.length}`);
  for (const i of pub.issues.slice(0, 30)) console.log(`  ${i.rule}\t${i.at}`);
  if (pub.issues.length) failed = true;

  const gfile = resolve(process.cwd(), 'data/global/us-corpus.json');
  if (existsSync(gfile)) {
    const g = validateGlobal(JSON.parse(readFileSync(gfile, 'utf8')));
    const gs = g.stats;
    console.log(`global(US): companies ${gs.companies}/10, events ${gs.events} (verified ${gs.verified}, unverified ${gs.unverified}, reviewed ${gs.reviewed}), sources ${gs.sources} (quote ${gs.withQuote}), issues ${g.issues.length}`);
    for (const i of g.issues.slice(0, 30)) console.log(`  ${i.rule}\t${i.at}`);
    if (g.issues.length) failed = true;
  }

  const dir = process.env.ATLAS_PRIVATE_DIR;
  if (dir && existsSync(join(dir, 'data', 'events.json'))) {
    const a = loadPrivate(dir);
    const pr = validatePrivate(a);
    const p = pr.stats;
    console.log(`private: events ${p.events} (opened ${p.verified}, unverified ${p.unverified}, reviewed ${p.reviewed}), sources ${p.sources} (quote ${p.withQuote}), roster ${a.roster.rows.length}, issues ${pr.issues.length}`);
    const counts = new Map<string, number>();
    for (const i of pr.issues) counts.set(i.rule, (counts.get(i.rule) ?? 0) + 1);
    for (const [rule, n] of counts) console.log(`  ${rule}\t${n}`);
    const t = a.report.target;
    const diff = [p.events - t.total, p.verified - t.verified, p.unverified - t.unverified];
    console.log(`private target ${t.total}/${t.verified}/${t.unverified} vs actual ${p.events}/${p.verified}/${p.unverified} (diff ${diff.join('/')})`);
    if (pr.issues.length) failed = true;
    const rf = join(dir, 'data', 'reviews.json');
    if (existsSync(rf)) {
      const reviews = (JSON.parse(readFileSync(rf, 'utf8')).reviews ?? []) as Obj[];
      const known = new Set<string>([
        ...a.events.map((e: Obj) => String(e.id)),
        ...((group.events as Obj[]) ?? []).map((e) => String(e.id)),
        ...(existsSync(gfile) ? (JSON.parse(readFileSync(gfile, 'utf8')).companies as Obj[]).flatMap((c) => (c.events as Obj[]).map((e) => String(e.id))) : []),
      ]);
      const bad = reviews.filter((r) => !known.has(String(r.event_id)) || !['approve', 'fix', 'reject'].includes(String(r.verdict)) || !String(r.reviewer ?? '').trim()).length;
      console.log(`reviews: ${reviews.length} recorded, ${new Set(reviews.map((r) => r.event_id)).size} events, invalid ${bad}`);
      if (bad) failed = true;
    } else console.log('reviews: none recorded yet');
  } else {
    console.log('private: not connected (ATLAS_PRIVATE_DIR unset or empty)');
  }
  process.exit(failed ? 1 : 0);
}
