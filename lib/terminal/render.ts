/**
 * 그리드 셀 → canvas 그리기 명령(순수 함수). 컴포넌트는 이 명령을 그대로 실행만 한다.
 * 전각 글자는 두 칸 폭 안에, 반각 글자는 한 칸 폭 안에 그린다(fillText maxWidth).
 */
import type { Cell, Color } from './grid';
import { COLS, ROWS } from './grid';

export type Theme = 'amber' | 'green';

/** 8색 팔레트. 형광 단말기라 색상 대신 같은 계열의 밝기 차이로 8색을 나눈다. */
export const PALETTES: Record<Theme, readonly string[]> = {
  amber: ['#0d0802', '#ff7a4d', '#e0a24a', '#ffe3a1', '#c7862c', '#ff9f73', '#ffc861', '#ffb43a'],
  green: ['#020d06', '#b8ff6a', '#29d978', '#c8ffe0', '#1fae63', '#8affd0', '#8affbb', '#3dff8f'],
};

export type DrawOp =
  | { op: 'rect'; x: number; y: number; w: number; h: number; color: string }
  | { op: 'text'; x: number; y: number; ch: string; maxWidth: number; color: string }
  | { op: 'line'; x: number; y: number; w: number; color: string };

export interface Metrics {
  cellW: number;
  cellH: number;
  /** 글자 기준선의 셀 안 위치 */
  baseline: number;
}

export function cellsToDrawOps(rows: Cell[][], theme: Theme, m: Metrics, cursor: { row: number; col: number } | null): DrawOp[] {
  const pal = PALETTES[theme];
  const ops: DrawOp[] = [{ op: 'rect', x: 0, y: 0, w: COLS * m.cellW, h: ROWS * m.cellH, color: pal[0]! }];
  rows.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) {
      const cell = line[c]!;
      if (cell.wideTail) continue;
      const wide = c + 1 < line.length && line[c + 1]!.wideTail;
      const span = wide ? 2 : 1;
      const isCursor = cursor !== null && cursor.row === r && cursor.col === c;
      let fg: Color = cell.fg;
      let bg: Color = cell.bg;
      if (cell.inverse !== isCursor) [fg, bg] = [bg, fg];
      const x = c * m.cellW;
      const y = r * m.cellH;
      const w = span * m.cellW;
      if (bg !== 0) ops.push({ op: 'rect', x, y, w, h: m.cellH, color: pal[bg]! });
      if (cell.ch !== ' ' && cell.ch !== '') ops.push({ op: 'text', x, y: y + m.baseline, ch: cell.ch, maxWidth: w, color: pal[fg]! });
      if (cell.underline) ops.push({ op: 'line', x, y: y + m.cellH - 2, w, color: pal[fg]! });
    }
  });
  return ops;
}
