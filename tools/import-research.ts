/**
 * 비공개 리서치 → 저장소 밖 비공개 JSON.
 *
 *   ATLAS_RESEARCH_DIR=<리서치의 research 폴더> ATLAS_PRIVATE_DIR=<비공개 폴더> npm run import:research
 *
 * - 저장소에는 이 코드만 있다. 입력·출력 경로는 환경변수로만 받고, 결과는 저장소 밖에만 쓴다.
 * - 읽는 것: jsonl/{A1,A2a,A2b,A3}의 행, jsonl/{A3R,A2R} 중 보강 행(그 접두어로 시작하는 ID),
 *   verify/{모듈}/source_norm.jsonl(주소 복원본), verify/{모듈}/열람확인.jsonl.
 * - 읽지 않는 것: raw/(보고서 전문), review/, meta/, A4(사건 없음), A5(대우 계보 밖).
 * - 사건은 확신도 high·medium만 넣는다. low는 건수만 센다.
 * - verified = 근거 출처 중 하나라도 원래 열람 표시가 있거나 열람 확인 결과가 '열림'.
 *   내용 검수는 0건이다(별도 작업).
 * - 발췌는 200자(NFC 기준 글자 수) 이하만 넣는다. quote_hash = sha256(NFC(quote)).
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, sep } from 'node:path';
import raw from '@/data/groups/daewoo.json';
import type { RawLineageGroup } from '@/lib/types';
import type { ArchiveEvent, ImportReport, PrivateArchive, Roster, RosterRow, SourceDoc, SourceRef } from '@/lib/archive/archive-types';
import { normName } from '@/lib/archive/repo';

type Row = Record<string, unknown> & { id: string };

export const BASE_MODULES = ['A1', 'A2a', 'A2b', 'A3'] as const;
export const SUPPLEMENT_MODULES = ['A3R', 'A2R'] as const;
export const EXCLUDED_MODULES = ['A4', 'A5'] as const;
export const QUOTE_MAX = 200;
export const TARGET = { total: 135, verified: 130, unverified: 5 };

const sha = (s: string) => createHash('sha256').update(s.normalize('NFC'), 'utf8').digest('hex');

function readJsonl(file: string): Row[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as Row);
}

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v : null;
}

function dateOnly(v: unknown): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v ?? ''));
  return m ? m[1]! : null;
}

export function buildPrivateArchive(researchDir: string, group: RawLineageGroup, now = new Date()): PrivateArchive {
  const modules = [...BASE_MODULES, ...SUPPLEMENT_MODULES];
  const rowsOf = (m: string, kind: string) => {
    const rows = readJsonl(join(researchDir, 'jsonl', m, `${kind}.jsonl`));
    return (SUPPLEMENT_MODULES as readonly string[]).includes(m) ? rows.filter((r) => r.id.startsWith(`${m}-`)) : rows;
  };

  // 출처와 열람 확인 결과(같은 ID는 같은 행이다)
  const srcRows = new Map<string, Row>();
  const checks = new Map<string, Row>();
  for (const m of modules) {
    for (const r of readJsonl(join(researchDir, 'verify', m, 'source_norm.jsonl'))) srcRows.set(r.id, r);
    for (const r of readJsonl(join(researchDir, 'verify', m, '열람확인.jsonl'))) checks.set(r.id, r);
  }
  const opened = (id: string) => srcRows.get(id)?.verified_opened === true || checks.get(id)?.['결과'] === '열림';

  // 엔티티(이름 대조용)
  const entities = new Map<string, Row>();
  for (const m of modules) for (const r of readJsonl(join(researchDir, 'jsonl', m, 'entity.jsonl'))) entities.set(r.id, r);

  // 공개 회사 이름 색인
  const affByName = new Map<string, string>();
  for (const a of group.affiliates) {
    for (const n of [a.name.ko, a.name.en, ...(a.aliases.ko ?? []), ...(a.aliases.en ?? [])]) {
      const k = normName(n);
      if (k && !affByName.has(k)) affByName.set(k, a.id);
    }
  }

  // 1998 명단: A1의 회사 엔티티
  const a1Companies = readJsonl(join(researchDir, 'jsonl', 'A1', 'entity.jsonl')).filter((e) => e.entity_type === 'company');
  const statusByName = new Map<string, Row>();
  for (const m of modules) {
    for (const e of readJsonl(join(researchDir, 'jsonl', m, 'entity.jsonl'))) {
      const k = normName(String(e.name_ko ?? ''));
      if (k && str(e.status_2026) && e.status_2026 !== 'unknown' && !statusByName.has(k)) statusByName.set(k, e);
    }
  }
  const rows: RosterRow[] = a1Companies.map((e, i) => {
    const name = String(e.name_ko ?? '').normalize('NFC');
    const k = normName(name);
    const st = statusByName.get(k);
    const ms = (e.source_ids as string[]) ?? [];
    return {
      order: i + 1,
      id: `roster-1998-${String(i + 1).padStart(2, '0')}`,
      name_ko: name,
      name_en: str(e.name_en),
      affiliate_id: affByName.get(k) ?? null,
      industry: null,
      dissolution: null,
      membership_sources: ms,
      verified: ms.some(opened),
      status_2026: st ? String(st.status_2026) : str(e.status_2026),
      current_group_ko: st ? str(st.current_group_ko) : null,
      status_sources: st ? ((st.source_ids as string[]) ?? []) : [],
    };
  });
  const rosterByName = new Map(rows.map((r) => [normName(r.name_ko), r]));

  // 사건
  let excludedLow = 0;
  const eventRows: Row[] = [];
  for (const m of modules) {
    for (const e of rowsOf(m, 'event')) {
      if (e.confidence === 'high' || e.confidence === 'medium') eventRows.push(e);
      else excludedLow++;
    }
  }
  const retrievedAt = (id: string) => dateOnly(checks.get(id)?.['확인 일시']) ?? dateOnly(srcRows.get(id)?.accessed_at);
  const quoteOf = (id: string): { quote: string | null; rejected: boolean } => {
    const q = str(srcRows.get(id)?.excerpt_original);
    if (!q) return { quote: null, rejected: false };
    const n = q.normalize('NFC');
    return [...n].length <= QUOTE_MAX ? { quote: n, rejected: false } : { quote: null, rejected: true };
  };
  const ref = (id: string): SourceRef => {
    const q = quoteOf(id).quote;
    return { doc_id: id, url: str(srcRows.get(id)?.url), retrieved_at: retrievedAt(id), quote: q, quote_hash: q ? sha(q) : null };
  };
  const companyIds = (entityIds: string[]) => {
    const out = new Set<string>();
    for (const id of entityIds) {
      const k = normName(String(entities.get(id)?.name_ko ?? ''));
      if (!k) continue;
      const r = rosterByName.get(k);
      if (r) out.add(r.id);
      const a = affByName.get(k);
      if (a) out.add(a);
    }
    return [...out];
  };
  const events: ArchiveEvent[] = eventRows.map((e) => {
    const ids = ((e.source_ids as string[]) ?? []).filter(Boolean);
    return {
      id: e.id,
      date: String(e.date ?? ''),
      date_kind: str(e.date_kind),
      type: String(e.event_type ?? 'other'),
      title: { ko: String(e.description_ko ?? '').normalize('NFC') },
      company_ids: companyIds((e.entity_ids as string[]) ?? []),
      sources: ids.map(ref),
      verified: ids.some(opened),
      same_as: [],
      origin: 'private' as const,
    };
  });
  for (const e of events) {
    e.same_as = events
      .filter((o) => o !== e && o.date === e.date && o.type === e.type && o.company_ids.some((c) => e.company_ids.includes(c)))
      .map((o) => o.id);
  }

  // 41개사 언급: 설명에 '41개'가 든 사건의 출처
  const note41Docs = [...new Set(eventRows.concat(modules.flatMap((m) => rowsOf(m, 'event'))).filter((e) => String(e.description_ko ?? '').includes('41개')).flatMap((e) => (e.source_ids as string[]) ?? []))];
  const basisDocs = [...new Set(rows.flatMap((r) => r.membership_sources).filter((id) => srcRows.get(id)?.publisher === '공정거래위원회'))];

  // 출처 문서
  const used = new Set<string>([...events.flatMap((e) => e.sources.map((s) => s.doc_id)), ...rows.flatMap((r) => [...r.membership_sources, ...r.status_sources]), ...note41Docs]);
  let rejected = 0;
  const sources: SourceDoc[] = [...used]
    .filter((id) => srcRows.has(id))
    .map((id) => {
      const s = srcRows.get(id)!;
      const c = checks.get(id);
      const result = String(c?.['결과'] ?? '');
      const access = result === '열림' ? 'opened' : result === 'URL 없음' || !str(s.url) ? 'no_url' : 'not_opened';
      const q = quoteOf(id);
      if (q.rejected) rejected++;
      const doc: SourceDoc = {
        doc_id: id,
        title: String(s.title ?? '').normalize('NFC'),
        publisher: String(s.publisher ?? ''),
        byline: str(s.author),
        published_at: String(s.published_at ?? ''),
        url: str(s.url),
        lang: s.language === 'en' ? 'en' : 'ko',
        retrieved_at: retrievedAt(id),
        retrieved_basis: c ? 'open-check' : 'none',
        access,
        access_note: access === 'not_opened' ? (/차단|제한/.test(result) ? '차단·도구 제한' : result || null) : null,
        quote: q.quote,
        quote_hash: q.quote ? sha(q.quote) : null,
        source_hash: null,
        verified: opened(id),
        kind: str(s.kind),
      };
      if (q.rejected) doc.quote_rejected = 'over_200';
      return doc;
    });

  const roster: Roster = {
    basis: {
      authority_ko: '공정거래위원회',
      authority_en: 'Korea Fair Trade Commission',
      designated: '1998-04-15',
      posted: '1998-04-16',
      count: rows.length,
      doc_ids: basisDocs,
      order_note_ko: '순번은 리서치 기록 순서입니다. 공정위 원문의 게시 순서와는 아직 대조하지 않았습니다.',
      order_note_en: 'Row numbers follow the research record; they have not been checked against the order in the KFTC posting.',
    },
    note41: {
      doc_ids: note41Docs,
      gap_id: 'gap-roster-41',
      text_ko: "'41개사'는 1998-12-08 구조조정 계획 보도 수치이며 회사별 명단은 미확인입니다(빈칸 gap-roster-41). 37곳 목록을 보여 줍니다.",
      text_en: '"41 affiliates" is the figure in reports of the 1998-12-08 restructuring plan; no company-by-company list has been verified (gap gap-roster-41). Showing the 37-company list.',
    },
    rows,
  };

  const unverifiedIds = events.filter((e) => !e.verified).map((e) => e.id);
  const report: ImportReport = {
    generated_at: now.toISOString(),
    modules: [...modules],
    excluded_modules: [...EXCLUDED_MODULES],
    events_total: events.length,
    events_verified: events.length - unverifiedIds.length,
    events_unverified: unverifiedIds.length,
    events_unverified_ids: unverifiedIds,
    events_excluded_low: excludedLow,
    reviewed: 0,
    sources_total: sources.length,
    sources_with_quote: sources.filter((s) => s.quote).length,
    quotes_rejected_over_200: rejected,
    roster_rows: rows.length,
    roster_verified: rows.filter((r) => r.verified).length,
    target: TARGET,
  };
  return { roster, events, sources, report };
}

export function writePrivateArchive(dir: string, a: PrivateArchive): void {
  const data = join(dir, 'data');
  mkdirSync(data, { recursive: true, mode: 0o700 });
  chmodSync(dir, 0o700);
  chmodSync(data, 0o700);
  const files: [string, unknown][] = [
    ['roster-ftc-1998-04.json', a.roster],
    ['events.json', a.events],
    ['sources.json', a.sources],
    ['import-report.json', a.report],
  ];
  for (const [name, value] of files) {
    const p = join(data, name);
    writeFileSync(p, JSON.stringify(value, null, 2) + '\n', { mode: 0o600 });
    chmodSync(p, 0o600);
  }
}

if (process.argv[1] && /import-research/.test(process.argv[1])) {
  const researchDir = process.env.ATLAS_RESEARCH_DIR;
  const privateDir = process.env.ATLAS_PRIVATE_DIR;
  if (!researchDir || !privateDir) {
    console.error('ATLAS_RESEARCH_DIR and ATLAS_PRIVATE_DIR are required');
    process.exit(2);
  }
  const repoRoot = resolve(process.cwd()) + sep;
  if ((resolve(privateDir) + sep).startsWith(repoRoot)) {
    console.error('refusing: ATLAS_PRIVATE_DIR must be outside the repository');
    process.exit(2);
  }
  const a = buildPrivateArchive(resolve(researchDir), raw as unknown as RawLineageGroup);
  writePrivateArchive(resolve(privateDir), a);
  const r = a.report;
  console.log(
    `import: events ${r.events_total} (opened ${r.events_verified}, unverified ${r.events_unverified}, low excluded ${r.events_excluded_low}), ` +
      `sources ${r.sources_total} (quote ${r.sources_with_quote}, over-200 ${r.quotes_rejected_over_200}), roster ${r.roster_rows} (opened ${r.roster_verified}), reviewed ${r.reviewed}`,
  );
  console.log(`target(A5 excluded) ${TARGET.total}/${TARGET.verified}/${TARGET.unverified} -> actual ${r.events_total}/${r.events_verified}/${r.events_unverified}`);
}
