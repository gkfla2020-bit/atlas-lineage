import type { Lang } from '@/lib/types';
import type { ArchiveRepo } from '@/lib/archive/repo';
import { usCorpus, type GlobalCompany, type GlobalEvent } from '@/lib/archive/global';
import type { BotanicalModel, BotanicalPathState } from './model';

/**
 * Version 4 of the 2026 arrival: one world map with four realms.
 * - Above ground: today's business groups. ATLAS maps 102 of them (product description); only the groups
 *   that hold a former Daewoo affiliate, by the atlasGroupId of a recorded successor, get a name and light.
 * - Below ground: vanished groups. Daewoo is the one excavated chamber; other chambers stay sealed and unnamed.
 * - Across the sea: the US comparison corpus (SEC EDGAR), each company with the event that decides its outcome.
 * - The 1998 gate: the terminal, the way in.
 * Positions are editorial; nothing here encodes size, rank or value.
 */

export const WORLD = { width: 1920, height: 1100 } as const;
export const ATLAS_GROUP_COUNT = 102;

const KOREA = { x: 760, y: 230, hw: 27, hh: 15.5, cols: 12, rows: 9, depth: 300 } as const;
const US = { x: 1560, y: 560, hw: 30, hh: 17, cols: 5, rows: 2, depth: 40 } as const;

export type Realm = 'world' | 'korea' | 'under' | 'us' | 'gate';
export type ViewBox = [number, number, number, number];

/** Camera framing per zoom level. */
export const CAMERAS: Record<Realm, ViewBox> = {
  world: [40, 130, 1860, 880],
  korea: [400, 140, 1040, 600],
  under: [360, 400, 960, 560],
  us: [1380, 400, 520, 470],
  gate: [40, 560, 600, 440],
};

export interface Point { x: number; y: number }
export interface Lot extends Point { c: number; r: number; depth: number; district: string | null }

export interface WorldDistrict extends Point {
  /** ATLAS group id. */
  id: string;
  group: string;
  atlasUrl: string | null;
  companies: { key: string; ref: string; from: string; to: string; state: BotanicalPathState }[];
}

export interface WorldUSCompany extends Point {
  id: string;
  name: string;
  cohort: GlobalCompany['cohort'];
  fate: GlobalCompany['fate'];
  standing: boolean;
  outcome: GlobalEvent | null;
  events: GlobalEvent[];
}

export interface WorldLayout {
  korea: { lots: Lot[]; top: Point; right: Point; bottom: Point; left: Point; depth: number };
  districts: WorldDistrict[];
  chamber: Point & { w: number };
  sealed: (Point & { w: number })[];
  us: { lots: WorldUSCompany[]; top: Point; right: Point; bottom: Point; left: Point; depth: number };
  gate: Point;
  hw: number; hh: number; uhw: number; uhh: number;
}

const koreaIso = (c: number, r: number): Point => ({ x: KOREA.x + (c - r) * KOREA.hw, y: KOREA.y + (c + r) * KOREA.hh });
const usIso = (c: number, r: number): Point => ({ x: US.x + (c - r) * US.hw, y: US.y + (c + r) * US.hh });

/** The event that names a US company's outcome (design-copy rule 2): by event and year, never a binary. */
export function outcomeOf(company: GlobalCompany): GlobalEvent | null {
  const events = [...company.events].sort((a, b) => a.date.localeCompare(b.date));
  const last = (types: string[]) => [...events].reverse().find((event) => types.includes(event.type)) ?? null;
  const first = (types: string[]) => events.find((event) => types.includes(event.type)) ?? null;
  if (company.cohort === 'thrived') return last(['current_state']);
  if (company.fate === 'merged') return last(['merger']);
  if (company.fate === 'alive') return last(['emergence']) ?? first(['chapter11']);
  return first(['chapter11']) ?? last(['liquidation']);
}

export function layoutWorld(model: BotanicalModel, repo: ArchiveRepo, lang: Lang): WorldLayout {
  // Above ground: 102 lots, row by row.
  const lots: Lot[] = [];
  for (let r = 0; r < KOREA.rows && lots.length < ATLAS_GROUP_COUNT; r++) {
    for (let c = 0; c < KOREA.cols && lots.length < ATLAS_GROUP_COUNT; c++) {
      const p = koreaIso(c + 0.5, r + 0.5);
      lots.push({ ...p, c, r, depth: c + r, district: null });
    }
  }
  // Districts: groups of a recorded successor that ATLAS lists.
  const affiliates = new Map(repo.group.affiliates.map((affiliate) => [affiliate.id, affiliate]));
  const byGroup = new Map<string, WorldDistrict>();
  for (const path of model.paths) {
    if (path.state !== 'live' && path.state !== 'last') continue;
    const successor = affiliates.get(path.key)?.successor;
    if (!successor?.atlasGroupId || !successor.group) continue;
    const id = successor.atlasGroupId;
    const district = byGroup.get(id) ?? { id, group: lang === 'ko' ? successor.group.ko : successor.group.en, atlasUrl: successor.atlasUrl ?? null, companies: [], x: 0, y: 0 };
    district.companies.push({ key: path.key, ref: path.ref, from: path.from, to: path.to, state: path.state });
    byGroup.set(id, district);
  }
  const districts = [...byGroup.values()];
  // Spread the lit districts over the continent, deterministically.
  const order = [...lots].sort((a, b) => a.depth - b.depth || a.x - b.x);
  districts.forEach((district, index) => {
    const lot = order[Math.min(order.length - 1, Math.round(((index + 0.5) * order.length) / districts.length))]!;
    lot.district = district.id;
    district.x = lot.x;
    district.y = lot.y;
  });

  const top = koreaIso(0, 0), right = koreaIso(KOREA.cols, 0), bottom = koreaIso(KOREA.cols, KOREA.rows), left = koreaIso(0, KOREA.rows);
  const onLeftFace = (u: number, dz: number): Point => ({ x: left.x + (bottom.x - left.x) * u, y: left.y + (bottom.y - left.y) * u + dz });
  const chamber = { ...onLeftFace(0.33, 120), w: 120 };
  const sealed = [{ ...onLeftFace(0.06, 150), w: 70 }, { ...onLeftFace(0.66, 130), w: 70 }, { ...onLeftFace(0.84, 170), w: 60 }];

  const usLots: WorldUSCompany[] = usCorpus.companies.map((company, index) => {
    const p = usIso((index % US.cols) + 0.5, Math.floor(index / US.cols) + 0.5);
    return {
      ...p,
      id: company.id,
      name: company.name,
      cohort: company.cohort,
      fate: company.fate,
      standing: company.fate === 'alive',
      outcome: outcomeOf(company),
      events: [...company.events].sort((a, b) => a.date.localeCompare(b.date)),
    };
  });

  return {
    korea: { lots, top, right, bottom, left, depth: KOREA.depth },
    districts,
    chamber,
    sealed,
    us: { lots: usLots, top: usIso(0, 0), right: usIso(US.cols, 0), bottom: usIso(US.cols, US.rows), left: usIso(0, US.rows), depth: US.depth },
    gate: { x: 250, y: 820 },
    hw: KOREA.hw, hh: KOREA.hh, uhw: US.hw, uhh: US.hh,
  };
}

/** Share of the stage width left visible beside the detail panel. */
export const PANEL_SHARE = 0.7;

/** Camera for a realm; with the panel open the frame widens to the right so the subject stays clear of it. */
export function cameraFor(realm: Realm, withPanel: boolean): ViewBox {
  const [x, y, w, h] = CAMERAS[realm];
  return withPanel && realm !== 'world' ? [x, y, w / PANEL_SHARE, h] : [x, y, w, h];
}

/**
 * Which district names go above their building instead of below, so no two names overlap.
 * `width` estimates a label's width in world units; names are 18 units tall.
 */
export function labelSides(districts: Pick<WorldDistrict, 'id' | 'x' | 'y' | 'group'>[], width: (text: string) => number): Map<string, 'below' | 'above'> {
  const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const sides = new Map<string, 'below' | 'above'>();
  const box = (d: (typeof districts)[number], side: 'below' | 'above') => {
    const w = width(d.group) / 2 + 4;
    const y = side === 'below' ? d.y + 20 : d.y - 78;
    return { x0: d.x - w, x1: d.x + w, y0: y - 14, y1: y + 4 };
  };
  const hits = (b: ReturnType<typeof box>) => placed.some((p) => b.x0 < p.x1 && p.x0 < b.x1 && b.y0 < p.y1 && p.y0 < b.y1);
  for (const d of [...districts].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const below = box(d, 'below');
    const side = hits(below) && !hits(box(d, 'above')) ? 'above' : 'below';
    sides.set(d.id, side);
    placed.push(box(d, side));
  }
  return sides;
}

/** Linear camera tween between two view boxes; t in 0..1 with ease-in-out. */
export function tweenViewBox(from: ViewBox, to: ViewBox, t: number): ViewBox {
  const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  return from.map((value, index) => value + (to[index]! - value) * e) as ViewBox;
}
