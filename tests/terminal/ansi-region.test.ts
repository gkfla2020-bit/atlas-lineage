import { describe, expect, it } from 'vitest';
import { Grid, ROWS } from '@/lib/terminal/grid';
import { tokenize, writeAnsi, stripAnsi } from '@/lib/terminal/ansi';

// Spec 06 task 1.2: the writer understands the sequences the frame uses, so the browser renders the
// same bytes an SSH client receives.
describe('AnsiWriter frame sequences', () => {
  it('ESC 7 and ESC 8 are single tokens, not an ESC followed by a digit', () => {
    expect(tokenize('a\x1b7b\x1b8c')).toEqual(['a', '\x1b7', 'b', '\x1b8', 'c']);
    expect(stripAnsi('a\x1b7b\x1b8c')).toBe('abc');
  });

  it('CSI row;col H moves the cursor (1-based), CSI H goes home', () => {
    const g = new Grid();
    writeAnsi(g, '\x1b[3;5Hx');
    expect(g.toText().split('\n')[2]).toBe('    x');
    writeAnsi(g, '\x1b[Hy');
    expect(g.toText().split('\n')[0]).toBe('y');
  });

  it('CSI top;bottom r sets the region; CSI r resets it', () => {
    const g = new Grid();
    writeAnsi(g, '\x1b[2;24r');
    expect([g.top, g.bottom]).toEqual([1, 23]);
    writeAnsi(g, '\x1b[r');
    expect(g.fullRegion).toBe(true);
  });

  it('a frame drawn with save, move, write, region and restore leaves the cursor where it was', () => {
    const g = new Grid();
    writeAnsi(g, '\x1b[2;24r');
    writeAnsi(g, '\x1b[5;1Hhello');
    writeAnsi(g, `\x1b7\x1b[1;1H\x1b[7m STATUS \x1b[27m\x1b[${ROWS};1HKEYS\x1b[2;24r\x1b8`);
    const rows = g.toText().split('\n');
    expect(rows[0]).toBe(' STATUS');
    expect(rows[ROWS - 1]).toBe('KEYS');
    expect([g.row, g.col]).toEqual([4, 5]);
    expect(g.attr.inverse).toBe(false);
  });

  it('CSI 2 K blanks the cursor line; CSI 2 J clears only the region', () => {
    const g = new Grid();
    writeAnsi(g, '\x1b[1;1HSTATUS\x1b[25;1HKEYS\x1b[2;24r\x1b[6;1Hgone\x1b[2K');
    expect(g.toText().split('\n')[5]).toBe('');
    writeAnsi(g, '\x1b[7;1Hbody\x1b[2J');
    const rows = g.toText().split('\n');
    expect(rows[0]).toBe('STATUS');
    expect(rows[6]).toBe('');
    expect(rows[ROWS - 1]).toBe('KEYS');
  });
});
