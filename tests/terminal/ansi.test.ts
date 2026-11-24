import { describe, expect, it } from 'vitest';
import { Grid } from '@/lib/terminal/grid';
import { writeAnsi, writeLines } from '@/lib/terminal/ansi';
import { A } from '@/lib/terminal/format';
import { runCommand } from '@/lib/terminal/engine';

describe('ANSI to cell attributes', () => {
  it('maps inverse, underline, highlight and bold; strips links', () => {
    const g = new Grid();
    writeAnsi(g, `${A.r('R')}${A.u('U')}${A.hi('H')}${A.b('B')}${A.d('D')}N ${A.link('https://x.invalid/a', 'LINK')}`);
    const c = (i: number) => g.cellAt(0, i);
    expect(c(0)).toMatchObject({ ch: 'R', inverse: true, underline: false });
    expect(c(1)).toMatchObject({ ch: 'U', underline: true, inverse: false });
    expect(c(2)).toMatchObject({ ch: 'H', fg: 3 }); // 93 → 33
    expect(c(3)).toMatchObject({ ch: 'B', fg: 3 }); // 굵게 → 강조색
    expect(c(4)).toMatchObject({ ch: 'D', fg: 7 }); // 흐리게는 무시
    expect(c(5)).toMatchObject({ ch: 'N', fg: 7, inverse: false, underline: false });
    expect(g.toText().split('\n')[0]).toBe('RUHBDN LINK');
    expect(c(7)).toMatchObject({ ch: 'L', underline: true });
  });
  it('drops unknown escape sequences and resets attributes after each line', () => {
    const g = new Grid();
    writeAnsi(g, '\x1b[2J\x1b[Hok\x1b[7m');
    expect(g.attr.inverse).toBe(false);
    expect(g.toText().split('\n')[0]).toBe('ok');
  });
  it('snapshot: HELP attribute runs', () => {
    const g = new Grid();
    writeLines(g, runCommand('HELP', { lang: 'en', cols: 80 }).lines);
    expect(g.toAttrDump()).toMatchSnapshot();
  });
});
