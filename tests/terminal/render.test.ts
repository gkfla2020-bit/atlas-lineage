import { describe, expect, it } from 'vitest';
import { Grid } from '@/lib/terminal/grid';
import { writeAnsi } from '@/lib/terminal/ansi';
import { cellsToDrawOps, PALETTES } from '@/lib/terminal/render';

const M = { cellW: 10, cellH: 20, baseline: 15 };

describe('cellsToDrawOps', () => {
  it('draws a wide glyph once across two cells and skips its tail', () => {
    const g = new Grid();
    g.write('A가');
    const text = cellsToDrawOps(g.visibleRows(), 'amber', M, null).filter((o) => o.op === 'text');
    expect(text).toEqual([
      { op: 'text', x: 0, y: 15, ch: 'A', maxWidth: 10, color: PALETTES.amber[7] },
      { op: 'text', x: 10, y: 15, ch: '가', maxWidth: 20, color: PALETTES.amber[7] },
    ]);
  });
  it('inverse swaps colours, underline adds a line, cursor inverts its cell', () => {
    const g = new Grid();
    writeAnsi(g, '\x1b[7mR\x1b[27m\x1b[4mU\x1b[24m');
    const ops = cellsToDrawOps(g.visibleRows(), 'green', M, { row: 0, col: 2 });
    expect(ops).toContainEqual({ op: 'rect', x: 0, y: 0, w: 10, h: 20, color: PALETTES.green[7] });
    expect(ops).toContainEqual({ op: 'line', x: 10, y: 18, w: 10, color: PALETTES.green[7] });
    expect(ops).toContainEqual({ op: 'rect', x: 20, y: 0, w: 10, h: 20, color: PALETTES.green[7] });
  });
});
