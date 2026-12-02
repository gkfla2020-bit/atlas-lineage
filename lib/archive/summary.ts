/**
 * 회사 한 곳의 계보 요약: 손바뀜 횟수, 소요 햇수, 현재 상태, 근거 사료 건수,
 * 그리고 사건마다 법인(껍데기)인지 사업(알맹이)인지 구분.
 * 터미널(WHOIS·LINEAGE)과 2026 화면이 같은 함수를 쓴다. 기록에 없는 값은 null/unknown이다.
 *
 * 구분 규칙(유형으로 정한다. 사건마다 사람이 판단한 값이 아니다):
 * - 법인: 회사 그 자체가 바뀜. 지분 인수·합병·사명 변경·워크아웃·부도·청산·계열 분리
 * - 사업: 사업부·자산이 회사 사이를 옮겨 감. 분할·빅딜(사업 맞교환)·상표·매각, 그리고 이 회사가 한 인수(미국 비교군)
 */
import type { Affiliate, Localized, Transition, TransitionType } from '@/lib/types';
import { OWNERSHIP_TRANSITIONS } from '@/lib/types';
import type { ArchiveEvent } from './archive-types';
import type { GlobalCompany, GlobalHeadcount, GlobalRevenue } from './global';
import { yearOf } from '@/lib/lineage/dates';

export type Layer = 'entity' | 'business';

export const TRANSITION_LAYER: Record<TransitionType, Layer> = {
  'acquired-by-group': 'entity',
  'creditor-support': 'entity',
  'creditor-control': 'entity',
  workout: 'entity',
  'workout-exit': 'entity',
  'big-deal': 'business',
  acquired: 'entity',
  merged: 'entity',
  renamed: 'entity',
  split: 'business',
  separated: 'entity',
  default: 'entity',
  liquidation: 'entity',
  rehabilitation: 'entity',
  bankruptcy: 'entity',
  delisted: 'entity',
  divested: 'business',
};

const BUSINESS_RESEARCH_TYPES = new Set(['split', 'trademark', 'asset_sale', 'business_transfer', 'spin_off']);
export const researchLayer = (type: string): Layer => (BUSINESS_RESEARCH_TYPES.has(type) ? 'business' : 'entity');
const OWNERSHIP_RESEARCH_TYPES = new Set(['acquisition', 'sale', 'merger']);

export const LAYER_LABEL: Record<Layer, Localized> = {
  entity: { en: 'ENTITY', ko: '법인' },
  business: { en: 'BUSINESS', ko: '사업' },
};

/** 대우그룹 지배가 끝난 방식. 사용자 지정 4분류 + 미확인. */
export type Fate = 'alive' | 'merged' | 'sold' | 'liquidated' | 'unknown';
export const FATE_LABEL: Record<Fate, Localized> = {
  alive: { en: 'survives', ko: '존속' },
  merged: { en: 'merged', ko: '합병' },
  sold: { en: 'sold', ko: '매각' },
  liquidated: { en: 'liquidated', ko: '청산' },
  unknown: { en: 'unverified', ko: '미확인' },
};

export interface CompanySummary {
  /** 지배 주체가 바뀐 횟수(기록된 이전만, 같은 주체로의 재지원은 세지 않음) */
  ownerChanges: number;
  owners: string[];
  /** 마지막으로 기록된 변화의 해. 없으면 null */
  lastChangeYear: number | null;
  /** 1998부터 마지막 변화까지 햇수 */
  years: number | null;
  fate: Fate;
  /** 2026년 지금 법인이 있는가 */
  now: { state: 'exists' | 'gone' | 'unknown'; name: Localized | null; asOf: string | null };
  evidenceDocs: string[];
  layers: Record<Layer, number>;
  /**
   * 사업 사건 중 이 회사가 다른 회사·사업을 사 온 것(들어옴). 나머지 사업 사건은 나감(매각·분할).
   * null = 수집하지 않음(대우 아카이브는 계열사가 사 온 사업을 모으지 않는다).
   */
  acquisitionsIn: number | null;
}

/**
 * What the record holds for one company, counted one way on every screen: its events and the distinct sources those events cite.
 * `context` = events that are not themselves a change (a contract signing, a status report, an approval): they are in `events`
 * but not in the entity/business counts. events = entity + business + context.
 */
export interface RecordCounts { events: number; sources: number; sourceIds: string[]; context: number }
export type RecordedSummary = CompanySummary & { record: RecordCounts };
/** Public events of one Korean affiliate (the timeline the 3D world draws) and the distinct sources they cite. */
export function publicRecord(
  events: { id?: string; origin: string; company_ids: string[]; sources: { doc_id: string }[] }[],
  affiliateId: string,
  changeEventIds?: ReadonlySet<string>,
): RecordCounts {
  const mine = events.filter((e) => e.origin === 'public' && e.company_ids.includes(affiliateId));
  const sourceIds = [...new Set(mine.flatMap((e) => e.sources.map((s) => s.doc_id)))];
  const context = changeEventIds ? mine.filter((e) => !changeEventIds.has(e.id ?? '')).length : 0;
  return { events: mine.length, sources: sourceIds.length, sourceIds, context };
}

/** 미국 비교군에서 '이 회사가 사 온' 사건 유형 */
export const INBOUND_TYPES: ReadonlySet<string> = new Set(['acquisition']);

const START = 1998;

function yearsFrom(last: number | null) {
  return last === null ? null : Math.max(0, last - START);
}

/**
 * 날짜순 이전 기록과, 그 이전이 손바뀜(지배 주체가 바뀜)인지.
 * 요약의 손바뀜 횟수와 WHOIS 연도별 흐름의 *손바뀜 표시가 이 함수 하나에서 나온다.
 */
export function affiliateSteps(a: Affiliate): { tr: Transition; ownerChange: boolean }[] {
  const trs = [...a.transitions].sort((x, y) => x.date.localeCompare(y.date));
  let owner = '대우그룹';
  return trs.map((tr) => {
    if (!OWNERSHIP_TRANSITIONS.has(tr.type) || !tr.to || tr.to.name.ko === owner) return { tr, ownerChange: false };
    owner = tr.to.name.ko;
    return { tr, ownerChange: true };
  });
}

/** 리서치 사건 중 손바뀜으로 세는 유형(인수·매각·합병). */
export const isResearchOwnerChange = (type: string) => OWNERSHIP_RESEARCH_TYPES.has(type);

export function summarizeAffiliate(a: Affiliate, extra: ArchiveEvent[] = [], childCount = 0): CompanySummary {
  const steps = affiliateSteps(a);
  const trs = steps.map((s) => s.tr);
  const owners = ['대우그룹', ...steps.filter((s) => s.ownerChange).map((s) => s.tr.to!.name.ko)];
  const changes = owners.length - 1;
  const lastYear = trs.length ? yearOf(trs[trs.length - 1]!.date) : null;
  const liquidated = trs.some((t) => t.type === 'liquidation');
  let fate: Fate = 'unknown';
  if (a.status === 'liquidated' || (a.status === 'split' && liquidated)) fate = 'liquidated';
  else if (a.status === 'merged') fate = 'merged';
  else if (a.status === 'acquired') fate = 'sold';
  else if ((a.status === 'renamed' || a.status === 'separated') && a.successor?.current) fate = 'alive';
  const s = a.successor;
  const now: CompanySummary['now'] = s
    ? { state: s.current ? 'exists' : 'unknown', name: s.name, asOf: s.asOf }
    : liquidated
      ? { state: 'gone', name: null, asOf: trs.find((t) => t.type === 'liquidation')?.date ?? null }
      : { state: 'unknown', name: null, asOf: null };
  const docs = new Set<string>();
  for (const c of a.membershipEvidence) docs.add(c.id);
  for (const e of s?.evidence ?? []) docs.add(e.id);
  const layers: Record<Layer, number> = { entity: 0, business: 0 };
  for (const t of trs) layers[TRANSITION_LAYER[t.type]]++;
  if (childCount > 0 && !trs.some((t) => t.type === 'split')) layers.business++;
  for (const e of extra) {
    layers[researchLayer(e.type)]++;
    for (const r of e.sources) docs.add(r.doc_id);
  }
  return { ownerChanges: changes, owners, lastChangeYear: lastYear, years: yearsFrom(lastYear), fate, now, evidenceDocs: [...docs], layers, acquisitionsIn: null };
}

/** 공개 계보가 없는 명단 회사(비공개 리서치 사건만 있는 경우). */
export function summarizeResearch(events: ArchiveEvent[], status2026: string | null, statusDocs: string[], memberDocs: string[]): CompanySummary {
  const sorted = [...events].sort((x, y) => x.date.localeCompare(y.date));
  const changes = sorted.filter((e) => isResearchOwnerChange(e.type)).length;
  const lastYear = sorted.length ? yearOf(sorted[sorted.length - 1]!.date) : null;
  const fate: Fate =
    status2026 === 'active' ? 'alive' : status2026 === 'merged_away' ? 'merged' : status2026 === 'bankrupt' || status2026 === 'liquidated' ? 'liquidated' : 'unknown';
  const docs = new Set<string>([...memberDocs, ...statusDocs]);
  const layers: Record<Layer, number> = { entity: 0, business: 0 };
  for (const e of sorted) {
    layers[researchLayer(e.type)]++;
    for (const r of e.sources) docs.add(r.doc_id);
  }
  const now: CompanySummary['now'] =
    fate === 'alive' ? { state: 'exists', name: null, asOf: null } : fate === 'liquidated' || fate === 'merged' ? { state: 'gone', name: null, asOf: null } : { state: 'unknown', name: null, asOf: null };
  return { ownerChanges: changes, owners: [], lastChangeYear: lastYear, years: yearsFrom(lastYear), fate, now, evidenceDocs: [...docs], layers, acquisitionsIn: null };
}

/** 미국 비교군 회사(SEC 공시). 손바뀜은 공시가 지배권 이동을 밝힌 사건만, 햇수는 마지막 기록 사건까지. */
export function summarizeGlobal(g: GlobalCompany): CompanySummary {
  const evs = [...g.events].sort((x, y) => x.date.localeCompare(y.date));
  const docs = new Set<string>();
  const layers: Record<Layer, number> = { entity: 0, business: 0 };
  let inbound = 0;
  for (const e of evs) {
    layers[e.layer]++;
    if (e.layer === 'business' && INBOUND_TYPES.has(e.type)) inbound++;
    for (const r of e.sources) docs.add(r.doc_id);
  }
  for (const d of profileDocs(g)) docs.add(d);
  const last = evs.length ? yearOf(evs[evs.length - 1]!.date) : null;
  const name = g.current_name ? { en: g.current_name, ko: g.current_name } : null;
  const now: CompanySummary['now'] =
    g.fate === 'alive' ? { state: 'exists', name, asOf: evs[evs.length - 1]?.date ?? null } : g.fate === 'unknown' ? { state: 'unknown', name: null, asOf: null } : { state: 'gone', name, asOf: null };
  return { ownerChanges: g.owner_changes, owners: [], lastChangeYear: last, years: yearsFrom(last), fate: g.fate, now, evidenceDocs: [...docs], layers, acquisitionsIn: inbound };
}

/** 회사 정보 한 줄(직원 수·매출). 터미널 WHOIS와 2026 인스펙터가 같은 글을 쓴다. */
export interface ProfileLine {
  text: Localized;
  docs: string[];
  gaps: Localized[];
}

type ProfileEntry = { kind: 'fy1998' | 'latest' | 'last_annual'; as_of: string; doc_id: string };

/**
 * 1998 기준 -> 최근(또는 Chapter 11 전 마지막) 연차보고서. 공시에 없는 쪽은 '미확인'.
 * 같은 쪽에 값이 여럿이면(WorldCom 두 그룹) '+'로 잇는다. 합계를 새로 만들지 않는다.
 */
function profileLine<E extends ProfileEntry>(
  entries: E[],
  gaps: Localized[],
  fmt: (e: E, ko: boolean) => string,
): ProfileLine | null {
  if (!entries.length && !gaps.length) return null;
  const un = (ko: boolean) => (ko ? '미확인' : 'unverified');
  const side = (kinds: ProfileEntry['kind'][], ko: boolean) => {
    const es = entries.filter((e) => kinds.includes(e.kind));
    if (!es.length) return null;
    const last = es[0]!.kind === 'last_annual' ? (ko ? ' · Chapter 11 전 마지막 연차보고서' : ' · last annual report before Chapter 11') : '';
    return `${es[0]!.as_of} ${es.map((e) => fmt(e, ko)).join(' + ')}${last}`;
  };
  const line = (ko: boolean) => {
    const a = side(['fy1998'], ko);
    const b = side(['latest', 'last_annual'], ko);
    if (!a && !b) return un(ko);
    return `${a ?? `1998 ${un(ko)}`} -> ${b ?? (ko ? '최근 미확인' : 'latest unverified')}`;
  };
  return { text: { ko: line(true), en: line(false) }, docs: [...new Set(entries.map((e) => e.doc_id))], gaps };
}

const fieldGaps = (g: GlobalCompany, field: 'employees' | 'revenue'): Localized[] =>
  (g.profile?.gaps ?? []).filter((x) => x.field === field).map(({ ko, en }) => ({ ko, en }));

/** 미국 회사 직원 수 한 줄. */
export function headcountSummary(g: GlobalCompany): ProfileLine | null {
  return profileLine(g.profile?.employees ?? [], fieldGaps(g, 'employees'), (h: GlobalHeadcount, ko) => {
    const n = h.n.toLocaleString('en-US');
    const v = ko ? `${h.approx ? '약 ' : ''}${n}명` : `${h.approx ? 'approx. ' : ''}${n}`;
    return v + (h.note ? ` (${ko ? h.note.ko : h.note.en})` : '');
  });
}

const UNIT_KO: Record<GlobalRevenue['unit'], string> = { '': '', thousand: '천', million: '백만', billion: '십억' };

/** 공시에 적힌 그대로의 매출: 숫자·단위·용어. 반올림·환산하지 않는다. */
export function formatRevenue(v: GlobalRevenue, ko: boolean): string {
  const amount = ko ? `${v.text}${UNIT_KO[v.unit]} 달러` : `$${v.text}${v.unit ? ` ${v.unit}` : ''}`;
  const approx = v.approx ? (ko ? '약 ' : 'approx. ') : '';
  const note = v.note ? `, ${ko ? v.note.ko : v.note.en}` : '';
  return `${approx}${amount} (${v.term}${note})`;
}

/** 미국 회사 매출 한 줄. */
export function revenueSummary(g: GlobalCompany): ProfileLine | null {
  return profileLine(g.profile?.revenue ?? [], fieldGaps(g, 'revenue'), formatRevenue);
}

/** 회사 정보(직원 수·매출)가 인용한 문서. 근거 사료 건수에 들어간다(2026-11-23 결정). */
export function profileDocs(g: GlobalCompany): string[] {
  return [...new Set([...(g.profile?.employees ?? []), ...(g.profile?.revenue ?? [])].map((e) => e.doc_id))];
}
