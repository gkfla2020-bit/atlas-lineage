import type { Lang } from '@/lib/types';
import { PublicRepo } from '@/lib/archive/repo';
import { parsePartialDate } from '@/lib/lineage/dates';
import { GROUPS, PATHS, type Named, type WorldPath, type WorldState } from './data';

export const FEATURED_TRACE_IDS = ['daewoo-shipbuilding', 'daewoo-international', 'daewoo-securities'] as const;

export interface FirstVisitSource {
  id: string;
  title: string;
  publisher: string;
  publishedAt: string;
  url: string | null;
  /** Public verbatim text only for Seoul Economic Daily, within the repository limit. */
  excerpt: string | null;
  retrospective: boolean;
}

export interface FirstVisitEvent {
  eventId: string;
  date: string;
  type: string;
  relation: string;
  title: string;
  sources: FirstVisitSource[];
}

export interface FirstVisitTrace {
  id: string;
  currentName: string;
  formerName: string;
  state: WorldState;
  stateLabel: string;
  recordDate: string;
  groupName: string | null;
  events: FirstVisitEvent[];
  keyEvents: FirstVisitEvent[];
}

export interface FirstVisitSearchResult {
  id: string;
  title: string;
  formerName: string;
  groupName: string | null;
  state: WorldState;
  match: 'current' | 'former' | 'group';
  rank: number;
}

type UiLang = 'en' | 'ko';
const uiLang = (lang: Lang): UiLang => lang === 'ko' ? 'ko' : 'en';

const STATE_LABEL: Record<WorldState, Record<UiLang, string>> = {
  still: { en: 'Still here', ko: '아직 여기에' },
  last: { en: 'Last known', ko: '마지막 확인' },
  ended: { en: 'Ended', ko: '종료' },
  gap: { en: 'Record gap', ko: '후계 기록 없음' },
};

const RELATION_LABEL: Record<string, Record<UiLang, string>> = {
  split: { en: 'Split', ko: '분할' },
  spinoff: { en: 'Spin-off', ko: '분할' },
  acquired: { en: 'Acquired', ko: '인수' },
  acquisition: { en: 'Acquisition', ko: '인수' },
  'acquired-by-group': { en: 'Acquisition', ko: '인수' },
  merged: { en: 'Merged', ko: '합병' },
  merger: { en: 'Merger', ko: '합병' },
  renamed: { en: 'Renamed', ko: '사명 변경' },
  rename: { en: 'Renamed', ko: '사명 변경' },
  workout: { en: 'Workout', ko: '워크아웃' },
  'workout-exit': { en: 'Workout exit', ko: '워크아웃 졸업' },
  'creditor-control': { en: 'Creditor control', ko: '채권단 관리' },
  'creditor-support': { en: 'Creditor support', ko: '채권단 지원' },
  liquidation: { en: 'Liquidation', ko: '청산' },
  bankruptcy: { en: 'Bankruptcy', ko: '파산' },
  delisted: { en: 'Delisted', ko: '상장폐지' },
  default: { en: 'Default', ko: '부도' },
  'self-rescue': { en: 'Restructuring plan', ko: '자구안' },
  'acquisition-decision': { en: 'Acquisition decision', ko: '인수 결정' },
  alliance: { en: 'Alliance', ko: '제휴' },
  approval: { en: 'Approval', ko: '승인' },
  'big-deal': { en: 'Big Deal', ko: '빅딜' },
  'court-ruling': { en: 'Court ruling', ko: '법원 결정' },
  divested: { en: 'Divestment', ko: '매각' },
  launch: { en: 'Launch', ko: '출범' },
  rehabilitation: { en: 'Rehabilitation', ko: '회생' },
  sale: { en: 'Sale', ko: '매각' },
  'sale-failed': { en: 'Failed sale', ko: '매각 무산' },
  separation: { en: 'Separation', ko: '분리' },
};

const L = (value: Named, lang: Lang) => value[uiLang(lang)] || value.ko || value.en;
const norm = (value: string | null | undefined) => (value ?? '').normalize('NFC').toLowerCase().replace(/[\s·.,&()\-]+/g, '');

function dayNumber(date: string): number | null {
  const p = parsePartialDate(date);
  if (!p) return null;
  return Date.UTC(p.year, (p.month ?? 1) - 1, p.day ?? 1) / 86_400_000;
}

export function isContemporarySource(eventDate: string, publishedAt: string): boolean {
  const a = dayNumber(eventDate);
  const b = dayNumber(publishedAt);
  return a !== null && b !== null && b - a <= 365;
}

/** Public excerpts are allowed only for Seoul Economic Daily editions, within the repository limit. */
function publicExcerpt(
  publisher: string,
  lang: string,
  quote: string | null | undefined,
): string | null {
  if (!publisher.startsWith('서울경제') || !quote) return null;
  if (lang === 'en') return quote.trim().split(/\s+/).length <= 30 ? quote : null;
  return [...quote].length <= 200 ? quote : null;
}

export function relationLabel(type: string, lang: Lang): string {
  return RELATION_LABEL[type]?.[uiLang(lang)] ?? (lang === 'ko' ? '기록' : 'Record');
}

function groupName(path: WorldPath, lang: Lang): string | null {
  const group = path.group ? GROUPS.find((g) => g.id === path.group) : null;
  return group ? L(group, lang) : null;
}

function eventView(eventId: string, lang: Lang): FirstVisitEvent | null {
  const event = PublicRepo.publicEvent(eventId);
  if (!event) return null;
  const sources = event.sources.flatMap((ref) => {
    const doc = PublicRepo.source(ref.doc_id);
    if (!doc) return [];
    return [{
      id: doc.doc_id,
      title: doc.title,
      publisher: doc.publisher,
      publishedAt: doc.published_at,
      url: ref.url,
      excerpt: publicExcerpt(doc.publisher, doc.lang, ref.quote),
      retrospective: !isContemporarySource(String(event.date), doc.published_at),
    }];
  });
  return {
    eventId: event.id,
    date: String(event.date),
    type: event.type,
    relation: relationLabel(event.type, lang),
    title: event.title[uiLang(lang)] ?? event.title.ko ?? event.title.en ?? '',
    sources,
  };
}

/** First, a recorded split if present (otherwise a middle event), and the last event. */
export function selectKeyEvents(events: FirstVisitEvent[]): FirstVisitEvent[] {
  if (events.length <= 3) return events;
  const first = events[0]!;
  const last = events.at(-1)!;
  const middle = events.slice(1, -1).find((event) => event.type === 'split' || event.type === 'spinoff')
    ?? events[Math.floor((events.length - 1) / 2)]!;
  return [...new Map([first, middle, last].map((event) => [event.eventId, event])).values()];
}

export function firstVisitTrace(id: string, lang: Lang): FirstVisitTrace | null {
  const path = PATHS.find((candidate) => candidate.id === id);
  if (!path) return null;
  const events = path.events
    .map((event) => eventView(event.eventId, lang))
    .filter((event): event is FirstVisitEvent => event !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
  return {
    id: path.id,
    currentName: path.to ? L(path.to, lang) : L(path.from, lang),
    formerName: L(path.from, lang),
    state: path.state,
    stateLabel: STATE_LABEL[path.state][uiLang(lang)],
    recordDate: path.date,
    groupName: groupName(path, lang),
    events,
    keyEvents: selectKeyEvents(events),
  };
}

export function featuredTraces(lang: Lang): FirstVisitTrace[] {
  return FEATURED_TRACE_IDS.map((id) => firstVisitTrace(id, lang)).filter((trace): trace is FirstVisitTrace => trace !== null);
}

export function searchFirstVisit(query: string, lang: Lang, limit = 8): FirstVisitSearchResult[] {
  const q = norm(query);
  if (!q) return [];
  const results: FirstVisitSearchResult[] = [];
  for (const path of PATHS) {
    const current = path.to ? L(path.to, lang) : L(path.from, lang);
    const former = L(path.from, lang);
    const group = groupName(path, lang);
    const fields: [FirstVisitSearchResult['match'], string][] = [['current', current], ['former', former], ['group', group ?? '']];
    const hit = fields.find(([, value]) => norm(value).includes(q));
    if (!hit) continue;
    results.push({
      id: path.id,
      title: current,
      formerName: former,
      groupName: group,
      state: path.state,
      match: hit[0],
      rank: norm(hit[1]).startsWith(q) ? 0 : 1,
    });
  }
  return results.sort((a, b) => a.rank - b.rank || a.title.localeCompare(b.title, uiLang(lang))).slice(0, limit);
}
