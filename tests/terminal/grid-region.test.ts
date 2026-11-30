import { describe, expect, it } from 'vitest';
import { Grid, ROWS } from '@/lib/terminal/grid';

// Spec 06 task 1.1: scroll region (DECSTBM), clear inside the region, cursor save/restore.
const fill = (g: Grid, row: number, text: string) => {
  g.moveTo(row, 0);
  g.write(text);
};

describe('Grid scroll region', () => {
  it('a line feed at the bottom of the region scrolls only the region', () => {
    const g = new Grid();
    fill(g, 0, 'STATUS');
    fill(g, ROWS - 1, 'KEYS');
    g.setScrollRegion(1, ROWS - 2);
    g.moveTo(1, 0);
    for (let i = 0; i < 30; i++) g.write(`line ${i}\n`);
    const rows = g.toText().split('\n');
    expect(rows[0]).toBe('STATUS');
    expect(rows[ROWS - 1]).toBe('KEYS');
    expect(rows[ROWS - 2]).toBe(''); // the cursor line after the last newline
    expect(rows[ROWS - 3]).toBe('line 29');
    expect(g.scrollbackLength).toBe(30 - (ROWS - 3));
  });

  it('without a region the whole screen scrolls as before', () => {
    const g = new Grid();
    fill(g, 0, 'TOP');
    g.moveTo(ROWS - 1, 0);
    g.write('x\n');
    expect(g.toText().split('\n')[0]).toBe('');
    expect(g.scrollbackText()).toBe('TOP');
  });

  it('clear() empties only the region and puts the cursor on its first line', () => {
    const g = new Grid();
    fill(g, 0, 'STATUS');
    fill(g, ROWS - 1, 'KEYS');
    g.setScrollRegion(1, ROWS - 2);
    fill(g, 5, 'content');
    g.clear();
    const rows = g.toText().split('\n');
    expect(rows[0]).toBe('STATUS');
    expect(rows[5]).toBe('');
    expect(rows[ROWS - 1]).toBe('KEYS');
    expect([g.row, g.col]).toEqual([1, 0]);
  });

  it('an invalid region resets to the full screen; setting a region homes the cursor', () => {
    const g = new Grid();
    g.moveTo(10, 10);
    g.setScrollRegion(1, 23);
    expect([g.row, g.col]).toEqual([0, 0]);
    g.setScrollRegion(5, 5);
    expect(g.fullRegion).toBe(true);
  });

  it('a line feed on a row below the region does not scroll', () => {
    const g = new Grid();
    g.setScrollRegion(1, ROWS - 2);
    fill(g, 3, 'kept');
    g.moveTo(ROWS - 1, 0);
    g.write('\n');
    expect(g.row).toBe(ROWS - 1);
    expect(g.toText().split('\n')[3]).toBe('kept');
  });

  it('save and restore bring back the cursor and the attributes', () => {
    const g = new Grid();
    g.moveTo(7, 12);
    g.setAttr({ inverse: true, fg: 3 });
    g.saveCursor();
    g.moveTo(0, 0);
    g.resetAttr();
    g.restoreCursor();
    expect([g.row, g.col]).toEqual([7, 12]);
    expect(g.attr.inverse).toBe(true);
    expect(g.attr.fg).toBe(3);
  });

  it('scrollback view keeps the rows outside the region fixed', () => {
    const g = new Grid();
    fill(g, 0, 'STATUS');
    fill(g, ROWS - 1, 'KEYS');
    g.setScrollRegion(1, ROWS - 2);
    g.moveTo(1, 0);
    for (let i = 0; i < 40; i++) g.write(`line ${i}\n`);
    g.scrollView(5);
    const rows = g.visibleRows().map(Grid.rowText);
    expect(rows).toHaveLength(ROWS);
    expect(rows[0]).toBe('STATUS');
    expect(rows[ROWS - 1]).toBe('KEYS');
    // Five lines up from the bottom of the region; the empty cursor line counts, as without a region.
    expect(rows[ROWS - 2]).toBe('line 35');
  });
});
