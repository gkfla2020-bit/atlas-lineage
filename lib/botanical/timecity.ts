import type { Lang } from '@/lib/types';
import type { ArchiveRepo } from '@/lib/archive/repo';
import type { BotanicalModel, BotanicalPath } from './model';
import { layoutCity, type CityLayout, type CityLot } from './city';

/**
 * Version 3 of the 2026 arrival: the archive city with time as a fourth axis.
 * Years before 2026 keep the 1998 campus (lots in editorial Daewoo order) and show what the archive
 * records for that year; at 2026 every building moves to the lot of the group it belongs to now.
 * Only recorded transitions change a building; the archive's own state decides ended, last known and gap.
 */

export const FIRST_YEAR = 1998;
export const LAST_YEAR = 2026;

/** Transition types that hand a company to a new owner. Joining Daewoo itself ('acquired-by-group') is not one. */
const OWNER_TYPES = new Set(['acquired', 'merged', 'big-deal']);

export interface CityTransition {
  key: string;
  id: string;
  date: string;
  year: number;
  type: string;
  /** Owner or entity after the change, in the reader's language. */
  to: string | null;
  eventId: string | null;
}

export type Phase = 'standing' | 'owned' | 'last' | 'ended' | 'gap';

export interface PathAt {
  phase: Phase;
  /** Latest recorded new owner up to this year. */
  owner: string | null;
  /** A transition is recorded in this very year. */
  changed: boolean;
  /** The recorded transition types of this very year (empty unless `changed`). */
  types: string[];
  /** Under creditor management: a workout or creditor control began and no workout exit followed yet. */
  managed: boolean;
}

/** Transition types that put a company under creditor management, and the one that ends it. */
const MANAGED_START = new Set(['workout', 'creditor-control']);
const MANAGED_END = 'workout-exit';
/** Types that end a company's life as a business. */
const ENDING_TYPES = new Set(['liquidation', 'bankruptcy', 'delisted', 'default']);

/** The one motion a building makes in the year it changes (docs/design/narrative/cinematic-plan.md, section 5). */
export type MotionVerb = 'split' | 'ended' | 'acquired';

export function motionVerb(types: string[]): MotionVerb | null {
  if (types.includes('split')) return 'split';
  if (types.some((t) => ENDING_TYPES.has(t))) return 'ended';
  if (types.some((t) => OWNER_TYPES.has(t) || t === 'acquired-by-group')) return 'acquired';
  return null;
}

const yearOf = (date: string) => Number(String(date).slice(0, 4));

export function cityTransitions(model: BotanicalModel, repo: ArchiveRepo, lang: Lang): CityTransition[] {
  const keys = new Set(model.paths.map((path) => path.key));
  return repo.group.affiliates
    .filter((affiliate) => keys.has(affiliate.id))
    .flatMap((affiliate) => affiliate.transitions.map((t) => ({
      key: affiliate.id,
      id: t.id,
      date: String(t.date),
      year: yearOf(String(t.date)),
      type: t.type,
      to: t.to ? (lang === 'ko' ? t.to.name.ko : t.to.name.en) || null : null,
      eventId: t.eventId ?? null,
    })))
    .sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}

export function pathAt(path: BotanicalPath, transitions: CityTransition[], year: number): PathAt {
  const own = transitions.filter((t) => t.key === path.key);
  const changed = own.some((t) => t.year === year);
  const types = own.filter((t) => t.year === year).map((t) => t.type);
  const upTo = own.filter((t) => t.year <= year);
  const lastStart = [...upTo].reverse().find((t) => MANAGED_START.has(t.type));
  const lastEnd = [...upTo].reverse().find((t) => t.type === MANAGED_END);
  const managed = Boolean(lastStart && (!lastEnd || lastStart.date > lastEnd.date));
  const ownerT = [...own].reverse().find((t) => t.year <= year && OWNER_TYPES.has(t.type) && t.to);
  const owner = ownerT?.to ?? null;
  if (path.state === 'ended' && year >= path.recordThrough) return { phase: 'ended', owner, changed, types, managed: false };
  if (path.state === 'gap' && year > path.recordThrough) return { phase: 'gap', owner, changed, types, managed: false };
  if (path.state === 'last' && year > path.recordThrough) return { phase: 'last', owner, changed, types, managed: false };
  return { phase: owner ? 'owned' : 'standing', owner, changed, types, managed };
}

export interface District {
  key: string;
  /** The group the company belongs to now; null for ended paths and record gaps. */
  group: string | null;
  atlasUrl: string | null;
}

export interface TimeCityLayout {
  city: CityLayout;
  /** 2026 order: still here by group name, then last known, ended, record gaps. */
  districts: District[];
  /** Where each path's building stands in 2026. */
  districtLot: Map<string, CityLot>;
}

const STATE_RANK: Record<BotanicalPath['state'], number> = { live: 0, last: 1, ended: 2, gap: 3 };

export function layoutTimeCity(model: BotanicalModel, repo: ArchiveRepo, lang: Lang): TimeCityLayout {
  const city = layoutCity(model, repo);
  const affiliates = new Map(repo.group.affiliates.map((affiliate) => [affiliate.id, affiliate]));
  const districts = model.paths.map((path) => {
    const successor = path.state === 'live' || path.state === 'last' ? affiliates.get(path.key)?.successor ?? null : null;
    return { key: path.key, state: path.state, group: successor?.group ? (lang === 'ko' ? successor.group.ko : successor.group.en) : null, atlasUrl: successor?.atlasUrl ?? null };
  }).sort((a, b) => STATE_RANK[a.state] - STATE_RANK[b.state] || (a.group ?? '').localeCompare(b.group ?? '', lang) || a.key.localeCompare(b.key))
    .map(({ key, group, atlasUrl }) => ({ key, group, atlasUrl }));
  const districtLot = new Map(districts.map((district, index) => [district.key, city.lots[index]!]));
  return { city, districts, districtLot };
}

/** Public events per year from 1998, for the dial's histogram. */
export function eventsPerYear(model: BotanicalModel): Map<number, number> {
  const counts = new Map<number, number>();
  for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) counts.set(year, 0);
  for (const event of model.events) if (counts.has(event.year)) counts.set(event.year, counts.get(event.year)! + 1);
  return counts;
}
