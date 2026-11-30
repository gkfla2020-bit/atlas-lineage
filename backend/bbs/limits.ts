import { isIP } from 'node:net';

export interface Limits {
  maxConnections: number;
  perAddress: number;
  perAddressPerMinute: number;
  maxBeforeShell: number;
  beforeShellMs: number;
  sessionMs: number;
  idleMs: number;
  tableSize: number;
}

/** Proposed defaults for product-owner confirmation (spec 05, open question 5). */
export const DEFAULT_LIMITS: Readonly<Limits> = {
  maxConnections: 32,
  perAddress: 4,
  perAddressPerMinute: 10,
  maxBeforeShell: 16,
  beforeShellMs: 30_000,
  sessionMs: 30 * 60_000,
  idleMs: 10 * 60_000,
  tableSize: 4_096,
};

export const REFUSAL_LINE = 'Too many sessions. Try again later.\r\n';
const MINUTE_MS = 60_000;

interface Entry {
  active: number;
  recent: number[];
  touchedAt: number;
}

export type Admission = { ok: true; release(): void } | { ok: false };

function ipv4Tail(parts: string[]): string[] {
  const tail = parts.at(-1);
  if (!tail?.includes('.')) return parts;
  const octets = tail.split('.').map(Number);
  if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return parts;
  return [...parts.slice(0, -1), ((octets[0]! << 8) | octets[1]!).toString(16), ((octets[2]! << 8) | octets[3]!).toString(16)];
}

function expandIpv6(address: string): string[] | null {
  const input = address.toLowerCase().split('%', 1)[0]!;
  const halves = input.split('::');
  if (halves.length > 2) return null;
  const left = ipv4Tail(halves[0] ? halves[0].split(':').filter(Boolean) : []);
  const right = ipv4Tail(halves[1] ? halves[1].split(':').filter(Boolean) : []);
  const missing = 8 - left.length - right.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;
  const full = [...left, ...Array.from({ length: missing }, () => '0'), ...right];
  if (full.length !== 8 || full.some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;
  return full.map((part) => part.padStart(4, '0'));
}

/** IPv4 stays exact; IPv4-mapped IPv6 becomes IPv4; native IPv6 is reduced to its /64 prefix. */
export function addressKey(address: string): string {
  const value = address.trim().toLowerCase();
  if (isIP(value) === 4) return `v4:${value}`;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(value)?.[1];
  if (mapped && isIP(mapped) === 4) return `v4:${mapped}`;
  if (isIP(value.split('%', 1)[0]!) !== 6) return 'unknown';
  const full = expandIpv6(value);
  return full ? `v6:${full.slice(0, 4).join(':')}` : 'unknown';
}

function assertLimits(limits: Limits): void {
  for (const [name, value] of Object.entries(limits)) {
    if (!Number.isSafeInteger(value) || value <= 0) throw new TypeError(`Invalid BBS limit: ${name}`);
  }
}

export interface AdmissionController {
  admit(address: string): Admission;
  stats(): { active: number; tracked: number };
}

export function createAdmission(limits: Limits, now: () => number = Date.now): AdmissionController {
  assertLimits(limits);
  const entries = new Map<string, Entry>();
  let active = 0;

  const prune = (key: string, entry: Entry, at: number) => {
    const cutoff = at - MINUTE_MS;
    entry.recent = entry.recent.filter((time) => time > cutoff);
    if (entry.active === 0 && entry.recent.length === 0) entries.delete(key);
  };

  const pruneAll = (at: number) => {
    for (const [key, entry] of entries) prune(key, entry, at);
  };

  const makeRoom = (at: number): boolean => {
    pruneAll(at);
    if (entries.size < limits.tableSize) return true;
    let oldest: { key: string; touchedAt: number } | null = null;
    for (const [key, entry] of entries) {
      if (entry.active !== 0) continue;
      if (!oldest || entry.touchedAt < oldest.touchedAt) oldest = { key, touchedAt: entry.touchedAt };
    }
    if (!oldest) return false;
    entries.delete(oldest.key);
    return true;
  };

  return {
    admit(address: string): Admission {
      const at = now();
      const key = addressKey(address);
      let entry = entries.get(key);
      if (entry) prune(key, entry, at);
      entry = entries.get(key);
      if (active >= limits.maxConnections) return { ok: false };
      if (entry && (entry.active >= limits.perAddress || entry.recent.length >= limits.perAddressPerMinute)) return { ok: false };
      if (!entry) {
        if (!makeRoom(at)) return { ok: false };
        entry = { active: 0, recent: [], touchedAt: at };
        entries.set(key, entry);
      }
      entry.active += 1;
      entry.recent.push(at);
      entry.touchedAt = at;
      active += 1;
      let released = false;
      return {
        ok: true,
        release() {
          if (released) return;
          released = true;
          const current = entries.get(key);
          if (!current) return;
          current.active = Math.max(0, current.active - 1);
          current.touchedAt = now();
          active = Math.max(0, active - 1);
          prune(key, current, current.touchedAt);
        },
      };
    },
    stats() {
      pruneAll(now());
      return { active, tracked: entries.size };
    },
  };
}
