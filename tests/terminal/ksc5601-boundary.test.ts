/**
 * KS C 5601(CP949) 완성형 경계: 2400bps로 흘려 쓸 때, 쪽을 넘길 때, 입력 줄에서
 * 전각 글자가 반쪽으로 깨지거나 남지 않는지 본다.
 */
import { describe, expect, it } from 'vitest';
import { Grid, COLS } from '@/lib/terminal/grid';
import { INPUT_MAX_WIDTH, PROMPT, TerminalSession } from '@/lib/terminal/session';
import { fixtureRepo } from './helpers';

const session = (fast: boolean) => new TerminalSession({ repo: fixtureRepo, lang: 'ko', fast, now: () => 0 });

/** 모든 줄에서 전각 머리 다음에는 꼬리가, 꼬리 앞에는 머리가 있어야 한다. */
function noOrphans(g: Grid) {
  for (const row of g.visibleRows()) {
    row.forEach((c, i) => {
      if (c.wideTail) {
        const head = row[i - 1];
        expect(head && !head.wideTail && head.ch !== ' ' && head.ch !== '').toBe(true);
      }
    });
  }
}

describe('streamed output equals FAST output for Hangul-heavy screens', () => {
  for (const cmd of ['WHOIS 대우조선해양', 'LINEAGE 대우중공업', 'TRACE 37', 'GO WHOIS']) {
    it.each([1, 2, 3, 5, 7])(`${cmd}, %i chars per pump`, (n) => {
      const a = session(false);
      const b = session(true);
      for (const s of [a, b]) {
        s.type(cmd);
        s.submit();
      }
      while (a.pump(n)) {
        /* n글자씩 */
      }
      expect(a.grid.toText()).toBe(b.grid.toText());
      expect(a.grid.toAttrDump()).toBe(b.grid.toAttrDump());
      noOrphans(a.grid);
    });
  }
});

describe('pager prompt is erased without leaving half a glyph', () => {
  it('N then P redraws cleanly in Korean', () => {
    const s = session(true);
    s.run('TRACE 37');
    for (const k of ['n', 'n', 'p', 'q']) {
      s.key(k);
      noOrphans(s.grid);
    }
    expect(s.grid.toText()).not.toMatch(/-- \d\/\d/);
  });
});

describe('input line at the right edge', () => {
  it('Hangul input stops before it would wrap; backspace removes two cells', () => {
    const s = session(true);
    s.prompt();
    s.flushAll();
    s.type('가'.repeat(40));
    expect([...s.input].length).toBe(Math.floor(INPUT_MAX_WIDTH / 2));
    expect(s.grid.row).toBe(0);
    expect(s.grid.col).toBe(PROMPT.length + Math.floor(INPUT_MAX_WIDTH / 2) * 2);
    expect(s.grid.col).toBeLessThan(COLS);
    const col = s.grid.col;
    s.backspace();
    expect(s.grid.col).toBe(col - 2);
    noOrphans(s.grid);
  });

  it('odd width: one ASCII then Hangul still fits without splitting', () => {
    const s = session(true);
    s.prompt();
    s.flushAll();
    s.type('A' + '한'.repeat(40));
    expect(1 + ([...s.input].length - 1) * 2).toBeLessThanOrEqual(INPUT_MAX_WIDTH);
    noOrphans(s.grid);
  });

  it('a wide glyph streamed into column 79 moves to the next row', () => {
    const g = new Grid();
    g.write('x'.repeat(79));
    g.write('대');
    expect(g.cellAt(0, 79).ch).toBe(' ');
    expect(g.cellAt(1, 0).ch).toBe('대');
    noOrphans(g);
  });

  it('overwriting either half of a wide glyph clears the other half', () => {
    const g = new Grid();
    g.write('대우');
    g.moveTo(0, 1);
    g.write('x'); // 꼬리를 덮음
    expect(g.cellAt(0, 0).ch).toBe(' ');
    g.moveTo(0, 2);
    g.write('y'); // '우'의 머리를 덮음
    expect(g.cellAt(0, 3).wideTail).toBe(false);
    noOrphans(g);
  });
});
