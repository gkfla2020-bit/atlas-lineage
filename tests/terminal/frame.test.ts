import { describe, expect, it } from 'vitest';
import { displayWidth } from '@/lib/text/width';
import { stripAnsi, writeAnsi } from '@/lib/terminal/ansi';
import { Grid, ROWS } from '@/lib/terminal/grid';
import { clock, fkeyCommand, FKEYS, frameBytes, keyBar, keyBarText, keyCells, statusLine, statusText } from '@/lib/terminal/frame';

// Spec 06 task 2.1: requirements 1 and 2.
const LANGS = ['ko', 'en'] as const;
const STATES = [
  { fast: false, elapsedMs: 6_000 },
  { fast: true, elapsedMs: 3_725_000 },
  { fast: false, elapsedMs: 0, pressed: 'F6' as const },
];

describe('frame: status line and key bar', () => {
  it('both lines are exactly 80 display columns in both languages, at both speeds', () => {
    for (const lang of LANGS)
      for (const s of STATES) {
        expect(displayWidth(statusText(s, lang))).toBe(80);
        expect(displayWidth(stripAnsi(statusLine(s, lang)))).toBe(80);
        expect(displayWidth(keyBarText(s, lang))).toBe(80);
        expect(displayWidth(stripAnsi(keyBar(s, lang)))).toBe(80);
      }
  });

  it('the status line holds the five fields in order, with ASCII separators', () => {
    expect(statusText({ fast: false, elapsedMs: 6_000 }, 'en').trimEnd()).toBe(' ATLAS-98 | 2400 BPS | ONLINE 00:00:06 | GUEST | public data only');
    expect(statusText({ fast: true, elapsedMs: 6_000 }, 'ko').trimEnd()).toBe(' ATLAS-98 | FAST | 접속 00:00:06 | 손님 | 공개 데이터만');
    expect(clock(3_725_000)).toBe('01:02:05');
  });

  it('the key bar lists only working keys; F2 shows the current speed', () => {
    expect(keyBarText({ fast: false, elapsedMs: 0 }, 'en').trimEnd()).toBe(' F1 Help  F2 2400  F3 Articles  F4 Trace  F5 2026  F6 Compare  F10 Main');
    expect(keyBarText({ fast: true, elapsedMs: 0 }, 'ko').trimEnd()).toBe(' F1 도움말  F2 FAST  F3 기사  F4 추적  F5 2026  F6 원문대조  F10 메인');
    expect(FKEYS).toEqual(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F10']);
  });

  it('each key runs the same engine command on every surface', () => {
    expect(fkeyCommand('F1', 'en')).toBe('HELP');
    expect(fkeyCommand('F2', 'ko')).toBeNull();
    expect(fkeyCommand('F3', 'ko')).toBe('ARTICLES 대우');
    expect(fkeyCommand('F4', 'en')).toBe('PATH Daewoo International');
    expect(fkeyCommand('F5', 'ko')).toBe('TO 2026');
    expect(fkeyCommand('F6', 'en')).toBe('COMPARE');
    expect(fkeyCommand('F10', 'ko')).toBe('GO MAIN');
  });

  it('key cells point at the columns of row 25 that hold each key', () => {
    for (const lang of LANGS) {
      const s = { fast: false, elapsedMs: 0 };
      const g = new Grid();
      writeAnsi(g, frameBytes(s, lang));
      const row = g.visibleRows()[ROWS - 1]!;
      for (const c of keyCells(s, lang)) {
        expect(row[c.from]!.ch + row[c.from + 1]!.ch).toBe(c.k.slice(0, 2));
        expect(row[c.from]!.inverse).toBe(true);
        expect(row[c.to + 1]!.ch).toBe(' ');
      }
    }
  });

  it('a pressed key shows its label in inverse too; others only the number', () => {
    const g = new Grid();
    const s = { fast: false, elapsedMs: 0, pressed: 'F3' as const };
    writeAnsi(g, frameBytes(s, 'en'));
    const row = g.visibleRows()[ROWS - 1]!;
    const cells = keyCells(s, 'en');
    const f3 = cells.find((c) => c.k === 'F3')!;
    const f1 = cells.find((c) => c.k === 'F1')!;
    expect(row[f3.to]!.inverse).toBe(true);
    expect(row[f1.to]!.inverse).toBe(false);
  });

  it('frameBytes draws rows 1 and 25, sets the region 2-24 and puts the cursor back', () => {
    const g = new Grid();
    g.moveTo(9, 7);
    writeAnsi(g, frameBytes({ fast: false, elapsedMs: 0 }, 'ko'));
    expect([g.top, g.bottom]).toEqual([1, ROWS - 2]);
    expect([g.row, g.col]).toEqual([9, 7]);
    const rows = g.toText().split('\n');
    expect(rows[0]!.startsWith(' ATLAS-98 | 2400 BPS')).toBe(true);
    expect(rows[ROWS - 1]!.startsWith(' F1 도움말')).toBe(true);
    expect(g.visibleRows()[0]!.every((c) => c.inverse || c.wideTail)).toBe(true);
  });
});
