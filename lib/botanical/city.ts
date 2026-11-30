import { normName, type ArchiveRepo } from '@/lib/archive/repo';
import type { BotanicalModel, BotanicalPath } from './model';

/**
 * Version 2 of the 2026 arrival: an isometric "archive city".
 * Every path gets one lot of the same size; a building of one fixed height stands on it only
 * while the company is still here or last known. Size, height and position carry no data:
 * lots follow the editorial order of BOTANICAL_ORDER, and height changes only for selection.
 */

export const CITY = {
  width: 1100,
  height: 840,
  cols: 6,
  /** Half the lot diagonal on screen. */
  hw: 86,
  hh: 56,
  originX: 430,
  originY: 150,
  /** One footprint and one height for every building. */
  buildingHalfWidth: 30,
  buildingHeight: 58,
  /** Baseline of a lot's name below the lot centre, on the ground in front of its building. */
  labelOffset: 30,
  /** Extra rise of the selected building (interaction focus, not data). */
  selectedLift: 20,
  plateDepth: 44,
} as const;

export type BuildingStyle = 'bands' | 'grid' | 'crown' | 'mullion';
export type Motif = 'ship' | 'construction' | 'machinery' | 'aero' | 'auto' | 'electronics' | 'finance' | 'trade' | 'industry';

export interface CityLot {
  key: string;
  index: number;
  col: number;
  row: number;
  x: number;
  y: number;
  /** Draw order: back to front. */
  depth: number;
  style: BuildingStyle;
  motif: Motif;
  label: string;
}

export interface CityLayout {
  lots: CityLot[];
  rows: number;
  root: { x: number; y: number };
  plate: { top: [number, number]; right: [number, number]; bottom: [number, number]; left: [number, number] };
}

const STYLES: BuildingStyle[] = ['bands', 'grid', 'crown', 'mullion'];

const iso = (c: number, r: number): [number, number] => [CITY.originX + (c - r) * CITY.hw, CITY.originY + (c + r) * CITY.hh];

/** Illustration motif from the industry word in the affiliate's own English name; 'trade' when the name has none. */
export function motifFor(englishName: string): Motif {
  const n = englishName.toLowerCase();
  if (/shipbuilding/.test(n)) return 'ship';
  if (/aviation|aerospace/.test(n)) return 'aero';
  if (/machinery/.test(n)) return 'machinery';
  if (/motor/.test(n)) return 'auto';
  if (/electronic|electric|telecom/.test(n)) return 'electronics';
  if (/securities|capital|diners|card/.test(n)) return 'finance';
  if (/e&c|construction|enterprises/.test(n)) return 'construction';
  if (/heavy/.test(n)) return 'industry';
  return 'trade';
}

export function shortLabel(text: string, max = 18): string {
  const chars = [...text];
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : text;
}

export function layoutCity(model: BotanicalModel, repo: ArchiveRepo): CityLayout {
  const rows = Math.max(1, Math.ceil(model.paths.length / CITY.cols));
  const affiliateById = new Map(repo.group.affiliates.map((affiliate) => [affiliate.id, affiliate]));
  const lots = model.paths.map((path, index) => {
    const col = index % CITY.cols;
    const row = Math.floor(index / CITY.cols);
    const [x, y] = iso(col + 0.5, row + 0.5);
    return {
      key: path.key,
      index,
      col,
      row,
      x,
      y,
      depth: col + row,
      style: STYLES[index % STYLES.length]!,
      motif: motifFor(affiliateById.get(path.key)?.name.en ?? ''),
      label: shortLabel(path.to || path.from),
    };
  });
  const [bx, by] = iso(CITY.cols, rows);
  return {
    lots,
    rows,
    root: { x: bx, y: by + CITY.plateDepth + 70 },
    plate: { top: iso(0, 0), right: iso(CITY.cols, 0), bottom: [bx, by], left: iso(0, rows) },
  };
}

/** The lineage curve from the 1998 root up to a lot, as SVG path data. */
export function routePath(root: { x: number; y: number }, lot: { x: number; y: number }): string {
  return `M${root.x} ${root.y} C${root.x} ${root.y - 130} ${lot.x} ${lot.y + 150} ${lot.x} ${lot.y}`;
}

/** Point on that curve for a date: 1998 (and earlier) at the root, 2026 at the lot. */
export function routePoint(root: { x: number; y: number }, lot: { x: number; y: number }, date: string): { x: number; y: number } {
  const year = Number(date.slice(0, 4));
  const t = Math.min(1, Math.max(0, ((Number.isFinite(year) ? year : 1998) - 1998) / (2026 - 1998)));
  const p = [[root.x, root.y], [root.x, root.y - 130], [lot.x, lot.y + 150], [lot.x, lot.y]] as const;
  const u = 1 - t;
  const b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return { x: b.reduce((s, w, i) => s + w * p[i]![0], 0), y: b.reduce((s, w, i) => s + w * p[i]![1], 0) };
}

export interface BlockFaces {
  top: string;
  left: string;
  right: string;
}

/** An isometric block on a lot centre: half-width bw on screen, height h, lifted by z. */
export function blockFaces(x: number, y: number, bw: number, h: number, z = 0): BlockFaces {
  const bh = bw * (CITY.hh / CITY.hw);
  const base = y - z;
  const top = base - h;
  return {
    top: `M${x} ${top - bh}L${x + bw} ${top}L${x} ${top + bh}L${x - bw} ${top}Z`,
    left: `M${x - bw} ${base}L${x} ${base + bh}L${x} ${top + bh}L${x - bw} ${top}Z`,
    right: `M${x} ${base + bh}L${x + bw} ${base}L${x + bw} ${top}L${x} ${top + bh}Z`,
  };
}

/**
 * A window strip on one face. u runs along the face (left face: outer corner to front edge;
 * right face: front edge to outer corner), z0..z1 is the height above the block base.
 */
export function faceStrip(face: 'left' | 'right', x: number, y: number, bw: number, u0: number, u1: number, z0: number, z1: number, lift = 0): string {
  const bh = bw * (CITY.hh / CITY.hw);
  const at = (u: number, z: number): string => {
    const px = face === 'left' ? x - bw + u * bw : x + u * bw;
    const py = (face === 'left' ? y + u * bh : y + bh - u * bh) - lift - z;
    return `${px.toFixed(1)} ${py.toFixed(1)}`;
  };
  return `M${at(u0, z0)}L${at(u1, z0)}L${at(u1, z1)}L${at(u0, z1)}Z`;
}

export function lotOutline(x: number, y: number, scale = 0.86): string {
  const w = CITY.hw * scale;
  const h = CITY.hh * scale;
  return `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`;
}

/** Paths whose old name, alias, current name or list number matches the query. */
export function searchCity(model: BotanicalModel, repo: ArchiveRepo, query: string): BotanicalPath[] {
  const raw = query.trim();
  if (!raw) return [];
  const num = /^#?(\d{1,3})$/.exec(raw);
  if (num) return model.paths.filter((path) => path.no === Number(num[1]));
  const q = normName(raw);
  if (!q) return [];
  const companies = new Map(repo.companiesIn('KR').map((company) => [company.key, company]));
  const scored = model.paths.flatMap((path) => {
    const company = companies.get(path.key);
    const successor = company?.affiliate?.successor?.name;
    const names = [path.from, path.to, ...(company?.names ?? []), successor?.ko ?? '', successor?.en ?? ''].filter(Boolean).map(normName);
    const score = names.some((name) => name === q) ? 0 : names.some((name) => name.startsWith(q)) ? 1 : names.some((name) => name.includes(q)) ? 2 : -1;
    return score < 0 ? [] : [{ path, score }];
  });
  return scored.sort((a, b) => a.score - b.score || (a.path.no ?? 999) - (b.path.no ?? 999)).map((item) => item.path);
}
