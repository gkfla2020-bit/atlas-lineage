/**
 * Mockup: the state of each Daewoo affiliate at the end of a given year, computed only
 * from verified transitions in daewoo.json. Anything the data does not state becomes
 * "being verified" (an archive gap), never a guess.
 */
import { OWNERSHIP_TRANSITIONS, type Affiliate, type Localized, type Transition } from '@/lib/types';
import { earliestKey, parsePartialDate, yearOf } from '@/lib/lineage/dates';
import { daewoo } from '@/lib/archive/load';

export const YEAR_MIN = 1998;
export const YEAR_MAX = 2026;
export const DISSOLVED = { year: 2000, month: 4 };

export type OwnerKind = 'group' | 'creditor' | 'buyer' | 'unknown';

export interface OwnerRef {
  key: string;
  name: Localized;
  kind: OwnerKind;
  since: string | null;
  sinceQualifier?: 'on' | 'by';
  eventId: string | null;
  atlasGroupId: string | null;
}

export interface AffiliateState {
  id: string;
  /** false = still a division of its parent at this year. */
  formed: boolean;
  name: Localized;
  last: Transition | null;
  /** Split into other records or in liquidation: no owner edge any more. */
  ended: boolean;
  owner: OwnerRef | null;
  /** Successor is the last verified state, not the present one. */
  staleSince: string | null;
  /** A recorded gap explains why the owner is unknown. */
  gapId: string | null;
}

/**
 * Known gaps that cover a span of years for one company (from daewoo.json `gaps`).
 * Inside the span the owner is shown as "being verified" even though an older owner exists.
 */
const GAP_SPANS: { gapId: string; affiliateId: string; from: number; to: number }[] = [
  { gapId: 'gap-trans-ssangyong-2004-2022', affiliateId: 'ssangyong-motor', from: 2005, to: 2021 },
];

const UNKNOWN: Localized = { en: 'Being verified', ko: '확인 중' };

function upTo(year: number) {
  return year * 10000 + 1231;
}

function key(date: string) {
  const p = parsePartialDate(date);
  return p ? earliestKey(p) : 99999999;
}

export function groupExists(year: number) {
  return year < DISSOLVED.year;
}

const childrenOf = new Map<string, Affiliate[]>();
for (const a of daewoo.affiliates) {
  if (a.parentId) childrenOf.set(a.parentId, [...(childrenOf.get(a.parentId) ?? []), a]);
}
export function children(id: string) {
  return childrenOf.get(id) ?? [];
}

export function stateAt(a: Affiliate, year: number): AffiliateState {
  const ts = a.transitions.filter((t) => key(t.date) <= upTo(year)).sort((x, y) => key(x.date) - key(y.date));
  const last = ts[ts.length - 1] ?? null;
  const formed = !a.parentId || ts.some((t) => t.type === 'split' || t.type === 'big-deal');

  let name = a.name;
  for (const t of ts) if (t.newName) name = t.newName;

  const hasChildren = children(a.id).length > 0;
  const ended =
    last?.type === 'liquidation' || (hasChildren && ts.some((t) => t.type === 'split'));

  let owner: OwnerRef | null = null;
  let gapId: string | null = null;
  if (formed && !ended) {
    let own: Transition | null = null;
    let reset = false;
    for (const t of ts) {
      if (OWNERSHIP_TRANSITIONS.has(t.type) && t.to) {
        own = t;
        reset = false;
      } else if (t.type === 'separated') reset = true;
      // A root company split for sale with no recorded successor: buyers are a gap.
      else if (t.type === 'split' && !a.parentId && !hasChildren) reset = true;
      // Leaving the workout ends bank management; a KDB shareholding stays.
      else if (t.type === 'workout-exit' && own?.type === 'creditor-control') reset = true;
    }
    const isDaewoo = own?.to?.name.en === 'Daewoo Group';
    if (own && !reset && !isDaewoo) {
      owner = {
        key: own.to!.atlasGroupId ?? own.to!.name.en,
        name: own.to!.name,
        kind: own.type === 'creditor-control' || own.type === 'creditor-support' ? 'creditor' : 'buyer',
        since: own.date,
        sinceQualifier: own.dateQualifier,
        eventId: own.eventId,
        atlasGroupId: own.to!.atlasGroupId,
      };
    } else if (!reset && groupExists(year) && (!a.parentId || formed)) {
      owner = {
        key: 'daewoo',
        name: daewoo.name,
        kind: 'group',
        since: isDaewoo ? own!.date : null,
        eventId: isDaewoo ? own!.eventId : null,
        atlasGroupId: null,
      };
    } else {
      owner = { key: 'unknown', name: UNKNOWN, kind: 'unknown', since: null, eventId: null, atlasGroupId: null };
      gapId = daewoo.gaps.find((g) => g.affiliateId === a.id)?.id ?? null;
    }
    const span = GAP_SPANS.find((s) => s.affiliateId === a.id && year >= s.from && year <= s.to);
    if (span) {
      owner = { key: 'unknown', name: UNKNOWN, kind: 'unknown', since: null, eventId: null, atlasGroupId: null };
      gapId = span.gapId;
    }
  }

  let staleSince: string | null = null;
  // No successor record: an owner is shown only for the year it was reported. Later years
  // are "last verified", never an assumed continuation.
  if (!a.successor && owner && owner.kind !== 'unknown' && owner.kind !== 'group' && last && year > (yearOf(last.date) ?? 9999)) {
    staleSince = last.date;
    owner = { key: 'unknown', name: UNKNOWN, kind: 'unknown', since: null, eventId: null, atlasGroupId: null };
    gapId = daewoo.gaps.find((g) => g.affiliateId === a.id)?.id ?? null;
  }
  const s = a.successor;
  if (s && !s.current && year > (yearOf(s.asOf) ?? 9999)) {
    staleSince = s.asOf;
    gapId = gapId ?? daewoo.gaps.find((g) => g.affiliateId === a.id && g.claimType === 'successor')?.id ?? null;
  }

  return { id: a.id, formed, name, last, ended, owner, staleSince, gapId };
}

export const TRANSITION_LABEL: Record<string, Localized> = {
  'acquired-by-group': { en: 'Joined Daewoo', ko: '대우 편입' },
  'creditor-support': { en: 'KDB support', ko: '산업은행 지원' },
  'creditor-control': { en: 'Bank management', ko: '은행 관리' },
  workout: { en: 'Workout', ko: '워크아웃' },
  'workout-exit': { en: 'Out of workout', ko: '워크아웃 졸업' },
  'big-deal': { en: 'Big deal', ko: '빅딜' },
  acquired: { en: 'Acquired', ko: '인수' },
  merged: { en: 'Merged', ko: '합병' },
  renamed: { en: 'Renamed', ko: '사명 변경' },
  split: { en: 'Split', ko: '분할' },
  separated: { en: 'Left the group', ko: '계열 분리' },
  default: { en: 'Final default', ko: '최종 부도' },
  liquidation: { en: 'In liquidation', ko: '청산' },
};

export const UNKNOWN_LABEL = UNKNOWN;
