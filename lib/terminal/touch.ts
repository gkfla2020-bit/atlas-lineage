/**
 * Touch input for phones (2026-12-01). A phone has no keyboard worth using on an 80-column BBS screen,
 * so the web terminal adds a key bar and makes numbered menu lines tappable. Every tap becomes the
 * keystrokes a typist would send (`2` + Enter, F1, N), so the engine, the screen bytes and the SSH /
 * telnet sessions do not change. Pure functions: the web component only wires them to the session.
 */
import type { Lang } from '@/lib/types';
import { fkeyLabel, type FKey } from './frame';

/** The part of a grid cell this module reads. */
export interface TouchCell {
  ch: string;
  wideTail: boolean;
}

/** One numbered menu item on a screen row: tapping columns `from`..`to` (0-based, inclusive) picks `n`. */
export interface MenuTarget {
  n: number;
  from: number;
  to: number;
}

/** Box-drawing characters that frame the main menu (KS X 1001 and ASCII). */
const FRAME = /[│┃|┌┐└┘─━]/;

/**
 * Numbered menu items on one screen row (`1. Daewoo Group 1998`, `5. Korea vs 10 U.S. cases · 6. Open …`).
 * Only numbers 1..menuLength count: the session resolves exactly those, as it does for a typed number.
 * An item runs from its number to the next item, a ` · ` separator, a frame line or two spaces.
 */
export function menuTargets(row: readonly TouchCell[], menuLength: number): MenuTarget[] {
  if (menuLength <= 0) return [];
  const chars: { ch: string; from: number; to: number }[] = [];
  row.forEach((cell, col) => {
    if (cell.wideTail) {
      const last = chars[chars.length - 1];
      if (last) last.to = col;
      return;
    }
    chars.push({ ch: cell.ch || ' ', from: col, to: col });
  });
  const text = chars.map((c) => c.ch).join('');
  const out: MenuTarget[] = [];
  const re = /(^|[\s(│┃|·])(\d{1,2})\.\s/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const n = Number(m[2]);
    const start = m.index + m[1]!.length;
    if (n < 1 || n > menuLength) continue;
    let end = start + m[2]!.length + 1;
    while (end < text.length) {
      const rest = text.slice(end);
      if (FRAME.test(text[end]!) || rest.startsWith('  ') || rest.startsWith(' · ') || /^\s\d{1,2}\.\s/.test(rest)) break;
      end++;
    }
    while (end > start && text[end - 1] === ' ') end--;
    out.push({ n, from: chars[start]!.from, to: chars[end - 1]!.to });
  }
  return out;
}

/** The menu item under a tapped cell, or null. */
export function menuHit(row: readonly TouchCell[], col: number, menuLength: number): number | null {
  return menuTargets(row, menuLength).find((t) => col >= t.from && col <= t.to)?.n ?? null;
}

export type TouchAction =
  | { kind: 'enter'; line: string }
  | { kind: 'fkey'; k: FKey }
  | { kind: 'key'; k: string }
  | { kind: 'keyboard' };

export interface TouchKey {
  id: string;
  /** What a typist would press, shown in reverse video like row 25 (`F1`, `N`). Empty for number keys. */
  code: string;
  label: string;
  action: TouchAction;
}

export interface TouchState {
  /** Items in the numbered list the session would resolve (session.menu). */
  menuLength: number;
  /** A long output is waiting for N / P / Q. */
  pager: boolean;
  fast: boolean;
}

/** At most this many number keys: two rows on a 320 px phone. Longer lists keep the typed path. */
export const MAX_NUMBER_KEYS = 12;

/** Function keys on the bar, in row 25 order. F2 (speed) and F6 (compare) stay on row 25 only. */
const BAR_FKEYS: readonly FKey[] = ['F10', 'F1', 'F3', 'F5'];

/**
 * The phone key bar for the current screen. `pick` answers the screen (a number, or a page key while a
 * long output waits); `commands` are row 25's keys plus a key that opens the phone's own keyboard.
 */
export function touchKeys(state: TouchState, lang: Lang): { pick: TouchKey[]; commands: TouchKey[] } {
  const ko = lang === 'ko';
  const pick: TouchKey[] = state.pager
    ? [
        { id: 'page-next', code: 'N', label: ko ? '다음 쪽' : 'Next page', action: { kind: 'key', k: 'n' } },
        { id: 'page-prev', code: 'P', label: ko ? '앞 쪽' : 'Previous', action: { kind: 'key', k: 'p' } },
        { id: 'page-quit', code: 'Q', label: ko ? '그만 보기' : 'Stop', action: { kind: 'key', k: 'q' } },
      ]
    : Array.from({ length: Math.min(state.menuLength, MAX_NUMBER_KEYS) }, (_, i) => ({
        id: `n${i + 1}`,
        code: '',
        label: String(i + 1),
        action: { kind: 'enter', line: String(i + 1) } as const,
      }));
  const frame = { fast: state.fast, elapsedMs: 0 };
  const commands: TouchKey[] = [
    ...BAR_FKEYS.map((k) => ({ id: k, code: k, label: fkeyLabel(k, frame, lang), action: { kind: 'fkey', k } as const })),
    { id: 'keyboard', code: '', label: ko ? '직접 입력' : 'Type', action: { kind: 'keyboard' } },
  ];
  return { pick, commands };
}
