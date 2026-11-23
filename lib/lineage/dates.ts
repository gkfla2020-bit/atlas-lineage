/**
 * Partial dates: 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD'.
 * Compared by their earliest possible day so that '2021' sorts before '2021-03'
 * (spec 02, Requirement 2.4).
 */

const PARTIAL_DATE = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/;

export interface ParsedDate {
  year: number;
  month: number | null;
  day: number | null;
  precision: 'year' | 'month' | 'day';
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parsePartialDate(value: unknown): ParsedDate | null {
  if (typeof value !== 'string') return null;
  const m = PARTIAL_DATE.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  if (year < 1900 || year > 2100) return null;
  if (m[2] === undefined) return { year, month: null, day: null, precision: 'year' };
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  if (m[3] === undefined) return { year, month, day: null, precision: 'month' };
  const day = Number(m[3]);
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day, precision: 'day' };
}

/** A full calendar date (YYYY-MM-DD) that really exists. */
export function isFullDate(value: unknown): value is string {
  const p = parsePartialDate(value);
  return p !== null && p.precision === 'day';
}

/** Earliest possible day as a sortable integer yyyymmdd. */
export function earliestKey(p: ParsedDate): number {
  return p.year * 10000 + (p.month ?? 1) * 100 + (p.day ?? 1);
}

/** Latest possible day as a sortable integer yyyymmdd. */
export function latestKey(p: ParsedDate): number {
  const month = p.month ?? 12;
  const day = p.day ?? daysInMonth(p.year, month);
  return p.year * 10000 + month * 100 + day;
}

/** Negative if a < b, 0 if their earliest days are equal, positive if a > b. Invalid dates sort last. */
export function comparePartialDates(a: string, b: string): number {
  const pa = parsePartialDate(a);
  const pb = parsePartialDate(b);
  if (!pa && !pb) return 0;
  if (!pa) return 1;
  if (!pb) return -1;
  return earliestKey(pa) - earliestKey(pb);
}

export function yearOf(value: string): number | null {
  return parsePartialDate(value)?.year ?? null;
}

/** Today's date in Korea Standard Time as YYYY-MM-DD. */
export function todayKst(now: Date = new Date()): string {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}
