import { describe, expect, it } from 'vitest';
import { Grid, ROWS } from '@/lib/terminal/grid';
import { PAGE_LINES_FRAMED, TerminalSession } from '@/lib/terminal/session';
import { statusText, keyBarText } from '@/lib/terminal/frame';
import { publicRepo } from './helpers';

// Spec 06 tasks 2.2-2.4 and 3.2: the session keeps rows 1 and 25 as its frame.
const T0 = Date.parse('2026-11-30T03:00:00Z');

function framed(lang: 'ko' | 'en' = 'en') {
  let now = T0;
  const s = new TerminalSession({ repo: publicRepo, lang, fast: true, frame: true, now: () => now });
  s.boot('2026-11-30');
  return { s, tick: (ms: number) => (now += ms) };
}
const row = (s: TerminalSession, r: number) => Grid.rowText(s.grid.visibleRows()[r]!);
const top = (s: TerminalSession) => row(s, 0);
const bottom = (s: TerminalSession) => row(s, ROWS - 1);

describe('session frame', () => {
  it('boot draws the status line on row 1 and the key bar on row 25, content in between', () => {
    const { s } = framed('ko');
    expect(top(s)).toBe(statusText({ fast: true, elapsedMs: 0 }, 'ko').trimEnd());
    expect(bottom(s)).toBe(keyBarText({ fast: true, elapsedMs: 0 }, 'ko').trimEnd());
    expect(s.grid.toText()).toContain('ATLAS LINEAGE :: 주메뉴');
    expect([s.grid.top, s.grid.bottom]).toEqual([1, ROWS - 2]);
  });

  it('long output scrolls between the bars; the bars never move', () => {
    const { s } = framed();
    for (const cmd of ['HELP', 'TRACE 37', 'WHOIS Daewoo Shipbuilding', 'LINEAGE Daewoo Heavy Industries', 'GO MAIN']) {
      s.run(cmd);
      expect(top(s).startsWith(' ATLAS-98 | FAST')).toBe(true);
      expect(bottom(s).startsWith(' F1 Help  F2 FAST')).toBe(true);
    }
  });

  it('the clock moves only when a prompt is printed (no timer)', () => {
    const { s, tick } = framed();
    tick(65_000);
    expect(top(s)).toContain('ONLINE 00:00:00');
    s.run('HELP');
    expect(top(s)).toContain('ONLINE 00:01:05');
  });

  it('CLS clears the content and keeps both bars', () => {
    const { s } = framed();
    s.run('CLS');
    const rows = s.grid.toText().split('\n');
    expect(rows[0]!.startsWith(' ATLAS-98')).toBe(true);
    expect(rows[ROWS - 1]!.startsWith(' F1 Help')).toBe(true);
    expect(rows.slice(1, ROWS - 1).filter((r) => r.trim() && !r.startsWith('ATLAS>'))).toEqual([]);
  });

  it('a page holds 21 lines when framed', () => {
    expect(PAGE_LINES_FRAMED).toBe(21);
    const { s } = framed();
    expect(s.pageLines).toBe(21);
    const r = s.run('ARTICLES DAEWOO');
    if (s.pager) expect(s.pager.pages[0]!.length).toBeLessThanOrEqual(21);
    expect(r.pages).toBeGreaterThanOrEqual(1);
    expect(bottom(s).startsWith(' F1 Help')).toBe(true);
  });

  it('the time machine TUI takes the full screen and the frame comes back on exit', () => {
    const { s } = framed('ko');
    s.run('TUI 1998');
    expect(s.grid.fullRegion).toBe(true);
    expect(top(s).startsWith(' ATLAS-98')).toBe(false);
    s.tmKey('ESC');
    expect(s.tm).toBeNull();
    expect(top(s).startsWith(' ATLAS-98')).toBe(true);
    expect(bottom(s).startsWith(' F1 도움말')).toBe(true);
    expect(s.grid.toText()).toContain('ATLAS LINEAGE :: 주메뉴');
  });

  it('F2 toggles the speed and redraws both bars', () => {
    const { s } = framed();
    expect(s.pressKey('F2')).toBeNull();
    expect(s.fast).toBe(false);
    expect(top(s)).toContain('2400 BPS');
    expect(bottom(s)).toContain('F2 2400');
  });

  it('a function key runs its command; the pressed cell is drawn once, then released at the prompt', () => {
    const { s } = framed('ko');
    const r = s.pressKey('F3')!;
    expect(r.ran).toBe('ARTICLES 대우');
    s.flushAll();
    const cells = s.grid.visibleRows()[ROWS - 1]!;
    // released: only the key numbers are inverse after the next prompt
    const inverseText = cells.filter((c) => c.inverse && !c.wideTail).map((c) => c.ch).join('');
    expect(inverseText).toBe('F1F2F3F4F5F6F10');
    expect(s.pressKey('F10')!.ran).toBe('GO MAIN');
  });

  it('without the frame option the session behaves as before (25 content rows)', () => {
    const s = new TerminalSession({ repo: publicRepo, lang: 'en', fast: true, now: () => T0 });
    s.boot('2026-11-30');
    expect(s.grid.fullRegion).toBe(true);
    expect(s.pageLines).toBe(23);
    expect(top(s).startsWith(' ATLAS-98 |')).toBe(false);
  });
});
