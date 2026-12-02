/**
 * The U.S. island (2026 NOW, VER 5): each company is a building made of its own filed events.
 * One floor is one event in data/global/us-corpus.json, stacked in date order, and the event's type picks
 * the floor's shape. Nothing is invented: no revenue, rank or value goes into a size or a position.
 * Design: docs/design/us-island/v1/plan.html (2026-12-01, approved by the team lead).
 *
 * Units are world units. Origin of a building = the centre of its footprint on the ground.
 * The island's long axis is z; the U.S. camera looks from -x/+z, so the -x and +z faces are the visible ones.
 */
import { usCorpus, type GlobalCompany } from '@/lib/archive/global';

export type FloorKind = 'podium' | 'floor';
export interface UsBox { x: number; z: number; w: number; d: number; h: number }
export interface UsFloor extends UsBox {
  /** The filed event this floor stands for. */
  type: string;
  date: string;
  /** Calendar year of the event: the floor is built while the year readout shows this year. 1998 rows stand from the start. */
  year: number;
  kind: FloorKind;
  /** Lights on (false from a Chapter 11 filing until an emergence). */
  lit: boolean;
  /** Plan effective or liquidation: drawn as an outline only. */
  ghost: boolean;
  /** A thin coloured band at the floor's foot. */
  band: 'rename' | 'chapter11' | null;
  /** Acquisition: a small block joined to this floor on a visible side. */
  annex: (UsBox & { side: 'x' | 'z' }) | null;
  /** Merged into another company: a bridge out of this floor toward the island's edge. */
  bridge: { length: number } | null;
}
export interface UsBuilding {
  id: string;
  floors: UsFloor[];
  /** Latest filing (current_state): a lit crown on the roof. */
  crown: (UsBox & { date: string; year: number }) | null;
  /** Roof height once every floor stands (2026). */
  height: number;
}

export const US_FLOOR = { foot: 2.2, podiumExtra: 0.9, podiumH: 0.75, floorH: 1.05, crownH: 0.35 } as const;

const yearOf = (date: string) => Number(date.slice(0, 4));

/** The building for one company, from its own events only. */
export function usBuildingPlan(company: GlobalCompany): UsBuilding {
  const F = US_FLOOR;
  const events = [...company.events].sort((a, b) => a.date.localeCompare(b.date));
  const latest = events.filter((e) => e.type === 'current_state').at(-1) ?? null;
  const body = events.filter((e) => e.type !== 'current_state');
  // The merger that ends the company (WorldCom into Verizon) is its last merger, and never its 1998 row.
  const endMerger = company.fate === 'merged' ? [...body].reverse().find((e) => e.type === 'merger' && e !== body[0]) ?? null : null;

  const floors: UsFloor[] = [];
  let lit = true;
  let ghost = false;
  let base: { x: number; z: number; w: number; d: number } = { x: 0, z: 0, w: F.foot, d: F.foot };
  let annexes = 0;
  body.forEach((e, i) => {
    const t = e.type;
    const f: UsFloor = {
      type: t, date: e.date, year: i === 0 ? 1998 : yearOf(e.date), kind: i === 0 ? 'podium' : 'floor',
      ...base, h: i === 0 ? F.podiumH : F.floorH, lit: lit && !ghost, ghost, band: null, annex: null, bridge: null,
    };
    if (i === 0) {
      // the 1998 row: a wide first floor; a 1998 merger fuses a second wing onto it
      f.w = F.foot + F.podiumExtra;
      f.d = F.foot + F.podiumExtra + (t === 'merger' ? 1.4 : 0);
      f.z = t === 'merger' ? -0.7 : 0;
    } else if (t === 'chapter11') {
      lit = false; f.lit = false; f.band = 'chapter11';
    } else if (t === 'emergence') {
      lit = true; base = { x: 0, z: 0, w: F.foot - 0.5, d: F.foot - 0.5 };
      Object.assign(f, base, { lit: true });
    } else if (t === 'asset_sale') {
      // a piece sold: the visible (+z) side is cut back
      const cut = Math.min(0.8, base.d - 0.9);
      f.d = base.d - cut; f.z = base.z - cut / 2;
    } else if (t === 'split_off') {
      f.x = base.x - 0.45; // the owner left: this floor sits off the line
    } else if (t === 'acquisition') {
      const side = annexes++ % 2 === 0 ? 'x' : 'z';
      const aw = 0.95, ad = 1.05, ah = F.floorH * 0.85;
      f.annex = side === 'x'
        ? { side, x: base.x - base.w / 2 - aw / 2, z: base.z + (annexes % 3 === 1 ? 0.35 : -0.35), w: aw, d: ad, h: ah }
        : { side, x: base.x + 0.35, z: base.z + base.d / 2 + aw / 2, w: ad, d: aw, h: ah };
    } else if (t === 'rename') {
      f.band = 'rename';
    } else if (t === 'plan_effective' || t === 'liquidation') {
      ghost = true; f.ghost = true; f.lit = false;
    } else if (t === 'merger' && e === endMerger) {
      f.bridge = { length: 2.6 };
    }
    floors.push(f);
  });
  const height = floors.reduce((s, f) => s + f.h, 0);
  const top = floors.at(-1)!;
  const crown = latest
    ? { x: top.x, z: top.z, w: Math.max(0.6, top.w - 1.0), d: Math.max(0.6, top.d - 1.0), h: F.crownH, date: latest.date, year: yearOf(latest.date) }
    : null;
  return { id: company.id, floors, crown, height: height + (crown ? crown.h : 0) };
}

export interface UsPlaced extends UsBuilding {
  /** Island-local position of the footprint centre. */
  x: number;
  z: number;
  block: 'still' | 'ended';
  row: 'back' | 'front';
}
export interface UsIslandLayout {
  buildings: UsPlaced[];
  /** Island slab, island-local. */
  isle: { x0: number; x1: number; z0: number; z1: number };
  /** The cross street between the two blocks (z range). */
  street: { z0: number; z1: number };
  blocks: Record<'still' | 'ended', { count: number; z0: number; z1: number }>;
}

const COL = 4.9, ROW_X = 2.6, STREET = 2.4, MARGIN = 2.4;
// small fixed offsets so the rows do not read as a ruled line (layout only)
const JITTER: [number, number][] = [[0.2, 0.25], [-0.25, -0.3], [-0.15, 0.4], [0.3, -0.2], [0.1, -0.35], [-0.2, 0.3]];

/**
 * Two blocks with a cross street: companies with a 2026-era latest filing (current_state) and those whose filings
 * ended. Inside each block, date order of the deciding event from far (-z) to near (+z), two rows that alternate.
 * The still-filing block (six, the busier buildings) sits at the near end, where the U.S. camera sees it largest.
 * `order` is the U.S. list already in that date order (the engine's US_ORDER).
 */
export function usIslandLayout(order: { id: string }[]): UsIslandLayout {
  const byId = new Map(usCorpus.companies.map((c) => [c.id, c]));
  const plans = order.map((u) => {
    const c = byId.get(u.id);
    if (!c) throw new Error(`no U.S. company ${u.id} in the corpus`);
    return usBuildingPlan(c);
  });
  const ended = plans.filter((p) => !p.crown), still = plans.filter((p) => p.crown);
  const place = (list: UsBuilding[], block: 'still' | 'ended', zFar: number): UsPlaced[] => list.map((p, i) => {
    const col = Math.floor(i / 2), back = i % 2 === 0;
    const [jx, jz] = JITTER[i % JITTER.length]!;
    return { ...p, block, row: back ? 'back' : 'front', x: (back ? ROW_X : -ROW_X) + jx, z: zFar + col * COL + (back ? 0 : 0.6) + jz };
  });
  // Date order runs far → near: the ended block (2001–2010) at the far end, the street, then the still block (2013–2026).
  // Column spacing is COL inside a block; the street adds STREET between the blocks. The whole run is centred on z = 0.
  const endedCols = Math.ceil(ended.length / 2), stillCols = Math.ceil(still.length / 2);
  const zEndedFar = -((endedCols + stillCols - 1) * COL + STREET) / 2;
  const zEndedNear = zEndedFar + (endedCols - 1) * COL;
  const zStillFar = zEndedNear + COL + STREET;
  const a = place(ended, 'ended', zEndedFar);
  const b = place(still, 'still', zStillFar);
  const mid = (zEndedNear + zStillFar) / 2 + 0.3; // the front row sits 0.6 nearer, so the gap's middle moves with it
  const buildings = [...a, ...b];
  const zs = buildings.map((p) => p.z), half = (US_FLOOR.foot + US_FLOOR.podiumExtra) / 2 + 1.4;
  const isle = { x0: -ROW_X - half - MARGIN / 2, x1: ROW_X + half + MARGIN / 2, z0: Math.min(...zs) - half - MARGIN / 2, z1: Math.max(...zs) + half + MARGIN / 2 };
  const span = (list: UsPlaced[]) => ({ count: list.length, z0: Math.min(...list.map((p) => p.z)), z1: Math.max(...list.map((p) => p.z)) });
  return { buildings, isle, street: { z0: mid - STREET / 2, z1: mid + STREET / 2 }, blocks: { ended: span(a), still: span(b) } };
}

/** How built a floor is at playback progress `p` (the engine's year progress: year Y shows while Y < p <= Y + 1). */
export const builtAt = (year: number, p: number) => (year <= 1998 ? 1 : Math.min(1, Math.max(0, (p - year) / 0.15)));
