/**
 * 터미널 명령이 쓰는 조회 계층. 엔진은 파일 시스템을 모르고 이 인터페이스만 쓴다.
 * - PublicRepo: 공개 데이터(daewoo.json)만.
 * - createRepo(public, private): 공개 + 비공개(저장소 밖 JSON, 서버나 로컬 dev에서만 읽어 넘김).
 * 시작할 때 색인을 한 번 만든다. 조회는 Map 조회 또는 회사 수(≤ 100) 만큼의 선형 탐색이다.
 */
import type { Affiliate, ArchiveGap, LineageGroup } from '@/lib/types';
import type { ArchiveEvent, PrivateArchive, Review, Roster, RosterRow, SourceDoc } from './archive-types';
import { daewoo, publisherLabel } from './load';
import { usCorpus, type GlobalCompany, type GlobalCorpus } from './global';

export interface Company {
  /** 공개 회사 ID 또는 명단 행 ID */
  key: string;
  /** LIST 번호(공개 회사만). `#번호`로 찾는다. */
  no: number | null;
  name_ko: string;
  name_en: string | null;
  names: string[];
  affiliate: Affiliate | null;
  roster: RosterRow | null;
  /** 미국 비교군 회사(SEC 공시) */
  global: GlobalCompany | null;
  country: 'KR' | 'US';
}

export interface FindResult {
  match: Company | null;
  candidates: Company[];
}

export interface ArchiveRepo {
  readonly privateConnected: boolean;
  readonly group: LineageGroup;
  roster(): Roster | null;
  /** 모든 회사(한국 + 미국) */
  companies(): Company[];
  /** 나라별 회사 */
  companiesIn(country: 'KR' | 'US'): Company[];
  readonly corpus: GlobalCorpus;
  findCompany(q: string): FindResult;
  similarCompanies(q: string): Company[];
  children(c: Company): Company[];
  eventsFor(c: Company): ArchiveEvent[];
  publicEvent(id: string): ArchiveEvent | null;
  source(docId: string): SourceDoc | null;
  similarSources(docId: string): string[];
  citedBy(docId: string): number;
  /** "대우 계열사 수" 주장을 확인할 때 본 출처 */
  countClaimSources(): SourceDoc[];
  gapsFor(affiliateId: string): ArchiveGap[];
  /** 대시보드 합계용: 모든 사건(공개 + 미국 + 비공개) */
  allEvents(): ArchiveEvent[];
  /** 대시보드 합계용: 모든 출처 문서 */
  allSources(): SourceDoc[];
}

/** 회사 이름 비교용 정규화: NFC, 소문자, 법인 표기·괄호 꼬리표·공백·구두점 제거. */
export function normName(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/\((구|잔존|현)\)/g, '')
    .replace(/㈜|\(주\)|주식회사|co\.,?\s*ltd\.?|corporation|corp\.?|inc\.?/g, '')
    .replace(/[\s.,·・'’"()\-–&]/g, '');
}

function publicSources(g: LineageGroup): SourceDoc[] {
  return g.sources.map((s) => ({
    doc_id: s.id,
    title: s.title,
    publisher: publisherLabel(s, 'ko'),
    byline: s.byline,
    published_at: s.publishedAt,
    url: s.url,
    lang: s.lang,
    retrieved_at: s.retrieved_at ?? null,
    retrieved_basis: s.retrieved_at ? 'source-ledger' : 'none',
    access: 'opened',
    access_note: null,
    quote: s.quote ?? null,
    quote_hash: s.quote_hash ?? null,
    source_hash: null,
    verified: true,
    kind: s.wire === 'yonhap' ? 'wire' : null,
  }));
}

function publicEvents(g: LineageGroup): ArchiveEvent[] {
  return g.events.map((e) => {
    const refs =
      e.sources ??
      [e.sourceArticle, ...e.additionalSources].map((s) => ({
        doc_id: s.id,
        url: s.url,
        retrieved_at: s.retrieved_at ?? null,
        quote: s.excerpt,
        quote_hash: null,
      }));
    return {
      id: e.id,
      date: e.date,
      date_kind: null,
      type: e.type,
      title: { ko: e.title.ko, en: e.title.en },
      company_ids: e.affiliateIds,
      sources: refs,
      verified: e.verified ?? refs.length > 0,
      same_as: [],
      origin: 'public' as const,
    };
  });
}

export const PUBLIC_COUNT_DOC = 'sed-12499840';

export function createRepo(group: LineageGroup = daewoo, priv: PrivateArchive | null = null, corpus: GlobalCorpus = usCorpus): ArchiveRepo {
  const sources = new Map<string, SourceDoc>();
  for (const s of publicSources(group)) sources.set(s.doc_id, s);
  for (const s of corpus.sources) if (!sources.has(s.doc_id)) sources.set(s.doc_id, s);
  for (const s of priv?.sources ?? []) if (!sources.has(s.doc_id)) sources.set(s.doc_id, s);
  const lowerIds = new Map([...sources.keys()].map((k) => [k.toLowerCase(), k]));

  const pubEvents = publicEvents(group);
  const pubEventById = new Map(pubEvents.map((e) => [e.id, e]));
  const usEvents = corpus.companies.flatMap((c) => c.events);
  // 검수 기록: 사건마다 가장 최근 것 하나(날짜순 마지막)
  const latest = new Map<string, { verdict: Review['verdict']; reviewed_at: string }>();
  for (const r of [...(priv?.reviews ?? [])].sort((x, y) => x.reviewed_at.localeCompare(y.reviewed_at))) latest.set(r.event_id, { verdict: r.verdict, reviewed_at: r.reviewed_at });
  const withReview = (e: ArchiveEvent): ArchiveEvent => (latest.has(e.id) ? { ...e, review: latest.get(e.id)! } : e);
  const privEvents = (priv?.events ?? []).map(withReview);
  for (let i = 0; i < pubEvents.length; i++) {
    pubEvents[i] = withReview(pubEvents[i]!);
    pubEventById.set(pubEvents[i]!.id, pubEvents[i]!);
  }
  const allEvents = [...pubEvents, ...usEvents.map(withReview), ...privEvents];
  const cited = new Map<string, number>();
  for (const e of allEvents) {
    for (const id of new Set(e.sources.map((s) => s.doc_id))) cited.set(id, (cited.get(id) ?? 0) + 1);
  }

  const companies: Company[] = group.affiliates.map((a, i) => ({
    key: a.id,
    no: i + 1,
    name_ko: a.name.ko,
    name_en: a.name.en,
    names: [a.name.ko, a.name.en, ...(a.aliases.ko ?? []), ...(a.aliases.en ?? [])],
    affiliate: a,
    roster: null,
    global: null,
    country: 'KR' as const,
  }));
  const byKey = new Map(companies.map((c) => [c.key, c]));
  for (const row of priv?.roster.rows ?? []) {
    const hit = row.affiliate_id ? byKey.get(row.affiliate_id) : undefined;
    if (hit) {
      hit.roster = row;
      hit.names.push(row.name_ko);
      continue;
    }
    const c: Company = {
      key: row.id,
      no: null,
      name_ko: row.name_ko,
      name_en: row.name_en,
      names: [row.name_ko, ...(row.name_en ? [row.name_en] : [])],
      affiliate: null,
      roster: row,
      global: null,
      country: 'KR',
    };
    companies.push(c);
    byKey.set(c.key, c);
  }
  for (const g of corpus.companies) {
    const c: Company = {
      key: g.id,
      no: null,
      name_ko: g.name,
      name_en: g.name,
      names: [g.name, ...(g.ticker ? [g.ticker] : []), g.cik, String(Number(g.cik)), ...g.aka],
      affiliate: null,
      roster: null,
      global: g,
      country: 'US',
    };
    companies.push(c);
    byKey.set(c.key, c);
  }
  const normIndex = companies.map((c) => ({ c, keys: [...new Set(c.names.map(normName))].filter(Boolean) }));

  function findCompany(qRaw: string): FindResult {
    const q = qRaw.trim();
    if (!q) return { match: null, candidates: [] };
    const num = /^#?(\d{1,6})$/.exec(q);
    if (num && q.startsWith('#')) {
      const n = Number(num[1]);
      return { match: companies.find((c) => c.no === n) ?? null, candidates: [] };
    }
    const direct = byKey.get(q) ?? byKey.get(q.toLowerCase());
    if (direct) return { match: direct, candidates: [] };
    const nq = normName(q);
    if (!nq) return { match: null, candidates: [] };
    const exact = normIndex.filter((x) => x.keys.includes(nq)).map((x) => x.c);
    if (exact.length === 1) return { match: exact[0]!, candidates: [] };
    if (exact.length > 1) return { match: null, candidates: exact.slice(0, 10) };
    const part = normIndex.filter((x) => x.keys.some((k) => k.includes(nq))).map((x) => x.c);
    if (part.length === 1) return { match: part[0]!, candidates: [] };
    return { match: null, candidates: part.slice(0, 10) };
  }

  function similarCompanies(qRaw: string): Company[] {
    const nq = normName(qRaw);
    if (nq.length < 2) return [];
    const head = nq.slice(0, 2);
    return normIndex.filter((x) => x.keys.some((k) => k.includes(head))).map((x) => x.c).slice(0, 5);
  }

  const gapsByAff = new Map<string, ArchiveGap[]>();
  for (const g of group.gaps) {
    if (!g.affiliateId) continue;
    gapsByAff.set(g.affiliateId, [...(gapsByAff.get(g.affiliateId) ?? []), g]);
  }

  return {
    privateConnected: priv !== null,
    group,
    roster: () => priv?.roster ?? null,
    companies: () => companies,
    companiesIn: (country) => companies.filter((c) => c.country === country),
    corpus,
    findCompany,
    similarCompanies,
    children: (c) => companies.filter((x) => x.affiliate && c.affiliate && x.affiliate.parentId === c.affiliate.id),
    eventsFor(c) {
      if (c.global) return c.global.events;
      const ids = new Set([c.key, ...(c.roster ? [c.roster.id] : [])]);
      return privEvents.filter((e) => e.company_ids.some((id) => ids.has(id)));
    },
    publicEvent: (id) => pubEventById.get(id) ?? null,
    source(docIdRaw) {
      const id = docIdRaw.trim();
      return sources.get(id) ?? sources.get(lowerIds.get(id.toLowerCase()) ?? '') ?? null;
    },
    similarSources(docIdRaw) {
      const q = docIdRaw.trim().toLowerCase();
      if (q.length < 3) return [];
      const digits = q.replace(/\D/g, '');
      return [...sources.keys()]
        .filter((k) => {
          const lk = k.toLowerCase();
          return lk.includes(q) || q.includes(lk) || (digits.length >= 4 && lk.includes(digits.slice(0, 4)));
        })
        .slice(0, 5);
    },
    citedBy: (id) => cited.get(id) ?? 0,
    countClaimSources() {
      const ids = [...(priv?.roster.basis.doc_ids ?? []), ...(priv?.roster.note41.doc_ids ?? []), PUBLIC_COUNT_DOC];
      return [...new Set(ids)].map((id) => sources.get(id)).filter((s): s is SourceDoc => !!s);
    },
    gapsFor: (id) => gapsByAff.get(id) ?? [],
    allEvents: () => allEvents,
    allSources: () => [...sources.values()],
  };
}

/** 공개 데이터만 쓰는 기본 저장소(비공개 폴더가 없을 때). */
export const PublicRepo: ArchiveRepo = createRepo();
