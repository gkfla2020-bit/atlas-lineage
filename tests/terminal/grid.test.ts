import { describe, expect, it } from 'vitest';
import { COLS, Grid, ROWS, SCROLLBACK_MAX } from '@/lib/terminal/grid';

describe('80×25 grid', () => {
  it('is fixed at 80×25', () => {
    const g = new Grid();
    expect([g.cols, g.rows]).toEqual([80, 25]);
    expect(g.toText().split('\n')).toHaveLength(ROWS);
    g.write('x'.repeat(500));
    expect(g.visibleRows().every((r) => r.length === COLS)).toBe(true);
  });

  it('wide glyph at col 78 fits; at col 79 it wraps and leaves a blank', () => {
    const g = new Grid();
    g.write('a'.repeat(78) + '가');
    expect(g.cellAt(0, 78).ch).toBe('가');
    expect(g.cellAt(0, 79).wideTail).toBe(true);
    const h = new Grid();
    h.write('a'.repeat(79) + '가');
    expect(h.cellAt(0, 79).ch).toBe(' ');
    expect(h.cellAt(1, 0).ch).toBe('가');
    expect(h.cellAt(1, 1).wideTail).toBe(true);
    expect([h.row, h.col]).toEqual([1, 2]);
  });

  it('exactly 80 columns then newline gives one line, not two', () => {
    const g = new Grid();
    g.write('b'.repeat(80) + '\nc');
    expect(g.toText().split('\n').slice(0, 2)).toEqual(['b'.repeat(80), 'c']);
  });

  it('keeps exactly 500 scrollback lines; the oldest kept is input line 101', () => {
    const g = new Grid();
    for (let i = 1; i <= 624; i++) g.write(`L${i}\n`);
    // 624줄 + 빈 마지막 줄 = 625줄. 화면 25줄, 스크롤백은 625-25=600줄 중 마지막 500줄.
    expect(g.scrollbackLength).toBe(SCROLLBACK_MAX);
    expect(g.scrollbackText().split('\n')[0]).toBe('L101');
  });

  it('backspace at (0,0) does nothing; on a wide glyph it erases two cells', () => {
    const g = new Grid();
    g.backspace();
    expect([g.row, g.col]).toEqual([0, 0]);
    g.write('A한');
    expect(g.col).toBe(3);
    g.backspace();
    expect(g.col).toBe(1);
    expect(g.toText().split('\n')[0]).toBe('A');
    expect(g.cellAt(0, 2).wideTail).toBe(false);
  });

  it('scrollView moves into scrollback and new output returns to the bottom', () => {
    const g = new Grid();
    for (let i = 0; i < 40; i++) g.write(`row${i}\n`);
    g.scrollView(10);
    expect(Grid.rowText(g.visibleRows()[0]!)).toBe('row6');
    g.scrollView(10_000);
    expect(g.viewOffset).toBe(g.scrollbackLength);
    g.write('x');
    expect(g.viewOffset).toBe(0);
  });

  it('snapshot: mixed Korean/ASCII screen', () => {
    const g = new Grid();
    g.write('ATLAS> TRACE 37\n대우그룹 계열사 37곳 :: 공정위 1998-04-15\n');
    expect(g.toText()).toMatchSnapshot();
  });
});
