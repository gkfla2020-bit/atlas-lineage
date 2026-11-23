/**
 * 합성 비공개 아카이브(테스트 전용). 실제 리서치 내용이 아니다.
 * ID는 모두 FIX- 접두어, 회사 이름은 대부분 '가상계열사 NN'이다.
 * 실제 공개 회사 두 곳(daewoo-corp, daewoo-heavy)에만 연결해 공개 데이터와 합쳐지는지 본다.
 */
import { createHash } from 'node:crypto';
import type { ArchiveEvent, PrivateArchive, RosterRow, SourceDoc } from '@/lib/archive/archive-types';

const sha = (s: string) => createHash('sha256').update(s.normalize('NFC'), 'utf8').digest('hex');

export const QUOTE_200 = (() => {
  const head = '합성 발췌문입니다. 이 문장은 테스트를 위해 만든 것이며 어떤 기사에서도 가져오지 않았습니다. ';
  let s = head;
  while ([...s].length < 200) s += '가';
  return [...s].slice(0, 200).join('');
})();

function src(id: string, over: Partial<SourceDoc>): SourceDoc {
  return {
    doc_id: id,
    title: `합성 문서 ${id}`,
    publisher: '가상기관',
    byline: null,
    published_at: '1998-04-16',
    url: `https://example.invalid/${id}`,
    lang: 'ko',
    retrieved_at: '2026-11-22',
    retrieved_basis: 'open-check',
    access: 'opened',
    access_note: null,
    quote: null,
    quote_hash: null,
    source_hash: null,
    verified: true,
    kind: null,
    ...over,
  };
}

export const FIX_SOURCES: SourceDoc[] = [
  src('FIX-SRC-0001', { title: '합성 1998년 대규모기업집단 지정 게시물', publisher: '공정거래위원회' }),
  src('FIX-SRC-0002', { title: '합성 기사: 200자 발췌', publisher: '가상일보', quote: QUOTE_200, quote_hash: sha(QUOTE_200) }),
  src('FIX-SRC-0003', { title: '합성 기사: 발췌가 200자를 넘어 넣지 않음', publisher: '가상일보', quote_rejected: 'over_200' }),
  src('FIX-SRC-0004', { title: '합성 기사: 열지 못함', publisher: '가상경제', access: 'not_opened', access_note: '차단·도구 제한', verified: false }),
  src('FIX-SRC-0005', { title: '합성 기사: 41개사 구조조정 계획', publisher: '가상일보', published_at: '1998-12-09' }),
];

const LONG_NAME = '가상장기명칭종합상사개발투자금융산업주식회사 해외건설부문';

export const FIX_ROWS: RosterRow[] = Array.from({ length: 37 }, (_, i) => {
  const n = i + 1;
  const base: RosterRow = {
    order: n,
    id: `roster-1998-${String(n).padStart(2, '0')}`,
    name_ko: `가상계열사 ${String(n).padStart(2, '0')}`,
    name_en: null,
    affiliate_id: null,
    industry: null,
    dissolution: null,
    membership_sources: ['FIX-SRC-0001'],
    verified: true,
    status_2026: null,
    current_group_ko: null,
    status_sources: [],
  };
  if (n === 1) return { ...base, name_ko: '㈜대우', affiliate_id: 'daewoo-corp' };
  if (n === 2) return { ...base, name_ko: '대우중공업', affiliate_id: 'daewoo-heavy', industry: '중공업' };
  if (n === 3) return { ...base, name_ko: LONG_NAME, dissolution: '청산' };
  if (n === 4) return { ...base, status_2026: 'active', current_group_ko: '가상그룹', status_sources: ['FIX-SRC-0002'] };
  if (n === 5) return { ...base, membership_sources: ['FIX-SRC-0004'], verified: false };
  return base;
});

function ev(id: string, date: string, type: string, title: string, company: string, docs: string[], verified: boolean): ArchiveEvent {
  return {
    id,
    date,
    date_kind: 'announced',
    type,
    title: { ko: title },
    company_ids: [company],
    sources: docs.map((d) => {
      const s = FIX_SOURCES.find((x) => x.doc_id === d)!;
      return { doc_id: d, url: s.url, retrieved_at: s.retrieved_at, quote: s.quote, quote_hash: s.quote_hash };
    }),
    verified,
    same_as: [],
    origin: 'private',
  };
}

export const FIX_EVENTS: ArchiveEvent[] = [
  ev('FIX-EVT-0001', '1999-08-26', 'workout', '합성 사건: 워크아웃 결정', 'roster-1998-04', ['FIX-SRC-0002'], true),
  ev('FIX-EVT-0002', '2003', 'sale', '합성 사건: 매각(근거 열지 못함)', 'roster-1998-04', ['FIX-SRC-0004'], false),
  ev('FIX-EVT-0003', '2000-12', 'split', '합성 사건: 분할', 'daewoo-corp', ['FIX-SRC-0002'], true),
];

export const FIXTURE: PrivateArchive = {
  roster: {
    basis: {
      authority_ko: '공정거래위원회',
      authority_en: 'Korea Fair Trade Commission',
      designated: '1998-04-15',
      posted: '1998-04-16',
      count: 37,
      doc_ids: ['FIX-SRC-0001'],
      order_note_ko: '순번은 합성 기록 순서입니다.',
      order_note_en: 'Row numbers follow the synthetic record.',
    },
    note41: {
      doc_ids: ['FIX-SRC-0005'],
      gap_id: 'gap-roster-41',
      text_ko: "'41개사'는 합성 구조조정 기사 수치이며 회사별 명단은 미확인입니다. 37곳 목록을 보여 줍니다.",
      text_en: '"41" is the figure in a synthetic restructuring story; no list is verified. Showing the 37-company list.',
    },
    rows: FIX_ROWS,
  },
  events: FIX_EVENTS,
  sources: FIX_SOURCES,
  report: {
    generated_at: '2026-11-23T00:00:00.000Z',
    modules: ['FIX'],
    excluded_modules: [],
    events_total: 3,
    events_verified: 2,
    events_unverified: 1,
    events_unverified_ids: ['FIX-EVT-0002'],
    events_excluded_low: 0,
    reviewed: 0,
    sources_total: 5,
    sources_with_quote: 1,
    quotes_rejected_over_200: 1,
    roster_rows: 37,
    roster_verified: 36,
    target: { total: 3, verified: 2, unverified: 1 },
  },
};
