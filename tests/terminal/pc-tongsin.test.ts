import { describe, expect, it } from 'vitest';
import { displayWidth } from '@/lib/text/width';
import { stripAnsi } from '@/lib/terminal/ansi';
import { mainMenu, MAIN_MENU } from '@/lib/terminal/navigation';
import { PALETTES } from '@/lib/terminal/render';
import { TerminalSession } from '@/lib/terminal/session';
import { parse } from '@/lib/terminal/parser';
import { publicRepo } from './helpers';

// Spec 07: the 1990s Korean PC tongsin screen (blue palette, boxed main menu, board-style article list).
const luminance = (hex: string) => {
  const f = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};

describe('PC tongsin palette', () => {
  it('every colour reads at 4.5:1 or more on the DOS blue background', () => {
    const [bg, ...fg] = PALETTES.pc;
    expect(bg).toBe('#0000aa');
    for (const c of fg) expect(contrast(c, bg!), c).toBeGreaterThanOrEqual(4.5);
  });

  it('COLOR PC / COLOR BLUE / COLOR 파랑 choose it; the other palettes stay reachable', () => {
    for (const a of ['COLOR PC', 'COLOR BLUE', 'COLOR 파랑']) expect(parse(a)).toEqual({ kind: 'COLOR', theme: 'pc' });
    expect(parse('COLOR AMBER')).toEqual({ kind: 'COLOR', theme: 'amber' });
    expect(parse('COLOR GREEN')).toEqual({ kind: 'COLOR', theme: 'green' });
    expect(parse('COLOR ANSI')).toEqual({ kind: 'COLOR', theme: 'ansi' });
  });
});

describe('PC tongsin main menu', () => {
  it('draws two columns of boxes, every line within 80 columns, in both languages', () => {
    for (const lang of ['ko', 'en'] as const) {
      const m = mainMenu(lang, 80);
      const plain = m.lines.map(stripAnsi);
      for (const l of plain) expect(displayWidth(l), l).toBeLessThanOrEqual(79);
      const boxRows = plain.filter((l) => l.includes('│'));
      expect(boxRows.length).toBeGreaterThan(0);
      for (const l of boxRows) expect(displayWidth(l)).toBe(79);
      expect(plain.filter((l) => l.includes('┌')).length).toBe(2);
      expect(plain.filter((l) => l.includes('└')).length).toBe(2);
    }
  });

  it('keeps the numbers and commands of the menu unchanged (1-8)', () => {
    const m = mainMenu('ko', 80);
    expect(m.menu).toEqual(MAIN_MENU.map((x) => x.cmd));
    const text = m.lines.map(stripAnsi).join('\n');
    for (let n = 1; n <= 8; n++) expect(text).toContain(`${n}. `);
  });

  it('falls back to the one-line list below 80 columns', () => {
    const plain = mainMenu('en', 60).lines.map(stripAnsi);
    expect(plain.some((l) => l.includes('│'))).toBe(false);
    expect(plain.join('\n')).toContain('GO DAEWOO');
  });

  it('with the frame on, banner + boxed menu + prompt fit between the bars (nothing scrolls away)', () => {
    for (const lang of ['ko', 'en'] as const) {
      const s = new TerminalSession({ repo: publicRepo, lang, fast: true, frame: true, now: () => 0 });
      s.boot('2026-11-30');
      expect(s.grid.scrollbackLength, lang).toBe(0);
    }
  });
});

describe('PC tongsin article board', () => {
  it('has a header row and two lines per article, all within 80 columns', () => {
    for (const lang of ['ko', 'en'] as const) {
      const s = new TerminalSession({ repo: publicRepo, lang, fast: true, now: () => 0 });
      s.prompt();
      const r = s.run(lang === 'ko' ? 'ARTICLES 대우' : 'ARTICLES DAEWOO');
      const lines = r.text.split('\n');
      expect(lines[1]).toContain(lang === 'ko' ? '사건일' : 'Event');
      for (const l of lines) expect(displayWidth(l), l).toBeLessThanOrEqual(79);
      // row 1 starts with the number, row 2 with the publisher
      expect(lines[3]!.trim().startsWith('1')).toBe(true);
      expect(lines[4]!.trim().startsWith(lang === 'ko' ? '서울경제' : 'Seoul Economic Daily')).toBe(true);
    }
  });
});
