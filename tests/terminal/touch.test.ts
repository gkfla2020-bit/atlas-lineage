import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { Grid } from '@/lib/terminal/grid';
import { TerminalSession } from '@/lib/terminal/session';
import { MAX_NUMBER_KEYS, menuHit, menuTargets, touchKeys, type TouchCell } from '@/lib/terminal/touch';

/** A plain row of cells from text (each character one column, as ASCII is). */
const row = (text: string): TouchCell[] => [...text.padEnd(80)].map((ch) => ({ ch, wideTail: false }));

const mainMenu = (lang: 'en' | 'ko') => {
  const s = new TerminalSession({ repo: PublicRepo, lang, fast: true, frame: true, now: () => 0 });
  s.prompt();
  s.run('GO MAIN');
  return s;
};

describe('menuTargets: numbered items on one row', () => {
  it('finds each item and stops at a separator', () => {
    const r = row('  5. Korea vs 10 U.S. cases · 6. Open the 2026 graph');
    expect(menuTargets(r, 8)).toEqual([
      { n: 5, from: 2, to: 26 },
      { n: 6, from: 30, to: 51 },
    ]);
  });

  it('stops at a frame line, so two menu boxes on one row stay apart', () => {
    const r = row(' │ 1. Daewoo Group 1998 │  │ 4. Search │');
    expect(menuTargets(r, 8).map((t) => t.n)).toEqual([1, 4]);
    expect(menuHit(r, 22, 8)).toBe(1); // the last character of item 1
    expect(menuHit(r, 24, 8)).toBeNull(); // the frame line after it
  });

  it('ignores numbers the session would not resolve, and prose that only looks numbered', () => {
    expect(menuTargets(row('  9. Not on this menu'), 8)).toEqual([]);
    expect(menuTargets(row('  1. Anything'), 0)).toEqual([]);
    expect(menuTargets(row('Number(1-8)  GO <code>  in 1998. The group'), 8)).toEqual([]);
  });

  it('counts a double-width Hangul character as two columns', () => {
    const cells: TouchCell[] = [];
    for (const ch of '1. 대우') {
      cells.push({ ch, wideTail: false });
      if (ch >= '가') cells.push({ ch: '', wideTail: true });
    }
    expect(menuTargets(cells, 3)).toEqual([{ n: 1, from: 0, to: 6 }]);
  });
});

describe('the real main menu (web = SSH bytes)', () => {
  it.each(['en', 'ko'] as const)('every item 1..menu length can be tapped (%s)', (lang) => {
    const s = mainMenu(lang);
    const n = s.menu?.length ?? 0;
    expect(n).toBeGreaterThan(0);
    const found = s.grid.visibleRows().flatMap((r) => menuTargets(r, n).map((t) => t.n));
    expect(new Set(found)).toEqual(new Set(Array.from({ length: n }, (_, i) => i + 1)));
  });

  it('a tap runs what typing the number runs', () => {
    const s = mainMenu('en');
    const rows = s.grid.visibleRows();
    const r = rows.findIndex((cells) => menuTargets(cells, s.menu!.length).some((t) => t.n === 2));
    const target = menuTargets(rows[r]!, s.menu!.length).find((t) => t.n === 2)!;
    const picked = menuHit(rows[r]!, target.from + 1, s.menu!.length);
    const expected = s.menu![1];
    const res = s.run(String(picked));
    expect(res.command).toBe('2');
    expect(res.ran).toBe(expected);
    expect(Grid.rowText(s.grid.visibleRows()[0]!)).toContain('ATLAS-98');
  });
});

describe('touchKeys: the phone key bar', () => {
  it('offers one key per menu item, capped', () => {
    expect(touchKeys({ menuLength: 8, pager: false, fast: true }, 'en').pick.map((k) => k.label)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    expect(touchKeys({ menuLength: 30, pager: false, fast: true }, 'en').pick).toHaveLength(MAX_NUMBER_KEYS);
    expect(touchKeys({ menuLength: 0, pager: false, fast: true }, 'en').pick).toEqual([]);
  });

  it('turns into page keys while a long output waits', () => {
    const { pick } = touchKeys({ menuLength: 8, pager: true, fast: true }, 'ko');
    expect(pick.map((k) => k.code)).toEqual(['N', 'P', 'Q']);
    expect(pick.every((k) => k.action.kind === 'key')).toBe(true);
  });

  it('uses row 25 names for its function keys', () => {
    const en = touchKeys({ menuLength: 0, pager: false, fast: true }, 'en').commands;
    expect(en.map((k) => `${k.code} ${k.label}`.trim())).toEqual(['F10 Main', 'F1 Help', 'F3 Articles', 'F5 2026', 'Type']);
    const ko = touchKeys({ menuLength: 0, pager: false, fast: true }, 'ko').commands;
    expect(ko.map((k) => k.label)).toEqual(['메인', '도움말', '기사', '2026', '직접 입력']);
  });
});
