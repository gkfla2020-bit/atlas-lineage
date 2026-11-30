import type { BotanicalEvent, BotanicalModel, BotanicalPath } from './model';

export type BotanicalLayoutMode = 'desktop' | 'mobile';

export interface BotanicalDimensions {
  width: number;
  height: number;
  rootX: number;
  rootY: number;
  familyY: number;
  trackY: number;
  xMin: number;
  xMax: number;
  labelRows: number[];
}

export interface BotanicalPathLayout extends BotanicalPath {
  index: number;
  x: number;
  familyX: number;
  stopY: number;
  labelY: number;
}

export interface BotanicalEventPoint {
  companyKey: string | null;
  x: number;
  y: number;
}

export interface BotanicalEventLayout extends BotanicalEvent {
  y: number;
  points: BotanicalEventPoint[];
}

export interface BotanicalLayout {
  mode: BotanicalLayoutMode;
  dimensions: BotanicalDimensions;
  paths: BotanicalPathLayout[];
  events: BotanicalEventLayout[];
}

const DESKTOP: BotanicalDimensions = {
  width: 1440,
  height: 1160,
  rootX: 720,
  rootY: 180,
  familyY: 260,
  trackY: 330,
  xMin: 300,
  xMax: 1365,
  labelRows: [1095, 1125],
};

const MOBILE: BotanicalDimensions = {
  width: 390,
  height: 610,
  rootX: 195,
  rootY: 92,
  familyY: 125,
  trackY: 150,
  xMin: 24,
  xMax: 366,
  labelRows: [582],
};

const KNOTS: Record<BotanicalLayoutMode, [number, number][]> = {
  desktop: [[1967, 90], [1978, 120], [1983, 140], [1998, 180], [1999, 250], [2000, 330], [2005, 470], [2010, 610], [2015, 750], [2020, 890], [2023, 980], [2026.99, 1060]],
  mobile: [[1998, 92], [2000, 150], [2005, 230], [2010, 310], [2015, 390], [2020, 470], [2026.99, 550]],
};

export function dateAsYear(date: string): number {
  const [yearText, monthText, dayText] = date.split('-');
  const year = Number(yearText);
  if (!Number.isFinite(year)) return 1998;
  const month = monthText ? Number(monthText) : 7;
  const day = dayText ? Number(dayText) : 15;
  return year + (month - 1) / 12 + (day - 1) / 365;
}

export function yearToY(year: number, mode: BotanicalLayoutMode): number {
  const knots = KNOTS[mode];
  if (year <= knots[0]![0]) return knots[0]![1];
  for (let index = 1; index < knots.length; index++) {
    const [nextYear, nextY] = knots[index]!;
    if (year > nextYear) continue;
    const [prevYear, prevY] = knots[index - 1]!;
    const share = (year - prevYear) / (nextYear - prevYear);
    return prevY + share * (nextY - prevY);
  }
  return knots.at(-1)![1];
}

export function layoutBotanical(model: BotanicalModel, mode: BotanicalLayoutMode = 'desktop'): BotanicalLayout {
  const dimensions = mode === 'desktop' ? DESKTOP : MOBILE;
  const xStep = model.paths.length > 1 ? (dimensions.xMax - dimensions.xMin) / (model.paths.length - 1) : 0;
  const paths: BotanicalPathLayout[] = model.paths.map((path, index) => ({
    ...path,
    index,
    x: dimensions.xMin + index * xStep,
    familyX: 0,
    stopY: yearToY(path.recordThrough + (path.state === 'live' ? 0.9 : 0.5), mode),
    labelY: dimensions.labelRows[index % dimensions.labelRows.length]!,
  }));
  const pathByKey = new Map(paths.map((path) => [path.key, path]));
  for (const path of paths) path.familyX = path.parentKey ? (pathByKey.get(path.parentKey)?.x ?? path.x) : path.x;

  const occupied = new Map<string, number>();
  const events: BotanicalEventLayout[] = model.events.map((event) => {
    const year = dateAsYear(event.date);
    const y = yearToY(year, mode);
    const targets = event.companyKeys.length > 0 ? event.companyKeys : [null];
    const points = targets.map((key) => {
      const path = key ? pathByKey.get(key) : null;
      let x = dimensions.rootX;
      if (path && year > 1998.99) x = year < 2000 ? path.familyX : path.x;
      const collisionKey = `${Math.round(x)}:${Math.round(y)}`;
      const count = occupied.get(collisionKey) ?? 0;
      occupied.set(collisionKey, count + 1);
      const offset = count === 0 ? 0 : (count % 2 === 1 ? 1 : -1) * Math.ceil(count / 2) * (mode === 'desktop' ? 5 : 2.5);
      return { companyKey: key, x: x + offset, y };
    });
    return { ...event, y, points };
  });
  return { mode, dimensions, paths, events };
}
