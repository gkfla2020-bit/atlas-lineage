/**
 * 그리드 셀 → canvas 그리기 명령(순수 함수). 컴포넌트는 이 명령을 그대로 실행만 한다.
 * 전각 글자는 두 칸 폭 안에, 반각 글자는 한 칸 폭 안에 그린다(fillText maxWidth).
 */
import type { Cell, Color } from './grid';
import { COLS, ROWS } from './grid';

export type Theme = 'pc' | 'amber' | 'green' | 'ansi';

/** 8색 팔레트. 형광 단말기라 색상 대신 같은 계열의 밝기 차이로 8색을 나눈다. */
export const PALETTES: Record<Theme, readonly string[]> = {
  /**
   * 1990년대 한국 PC통신(spec 07): DOS 파랑 바탕에 밝은 회색 글자, 노랑·하늘색 강조, 반전은 흰 막대에 파란 글자.
   * 바탕 #0000AA 위 대비: 글자 10.1, 노랑 12.5, 하늘 10.8, 초록 10.0, 자홍 5.9, 파랑 5.3, 빨강 4.9(모두 4.5:1 이상).
   */
  pc: ['#0000aa', '#ff7070', '#55ff55', '#ffff55', '#9999ff', '#ff77ff', '#55ffff', '#e0e0e0'],
  amber: ['#0d0802', '#ff7a4d', '#e0a24a', '#ffe3a1', '#c7862c', '#ff9f73', '#ffc861', '#ffb43a'],
  /** PC통신 ANSI 8색. 이야기 화면(STORY)이 쓴다. */
  ansi: ['#000000', '#ff5f56', '#5af78e', '#f3e55c', '#5c8dff', '#ff6ac1', '#3ee8ff', '#e6e6e6'],
  green: ['#020d06', '#b8ff6a', '#29d978', '#c8ffe0', '#1fae63', '#8affd0', '#8affbb', '#3dff8f'],
};

export type DrawOp =
  | { op: 'rect'; x: number; y: number; w: number; h: number; color: string }
  /** wide = 전각 글자(두 칸). 화면은 글자를 두 칸 상자에 꽉 차게 그린다. */
  | { op: 'text'; x: number; y: number; ch: string; maxWidth: number; wide: boolean; color: string }
  | { op: 'line'; x: number; y: number; w: number; color: string };

export interface Metrics {
  cellW: number;
  cellH: number;
  /** 글자 기준선의 셀 안 위치 */
  baseline: number;
}

/**
 * 괘선 글자(KS X 1001 선그리기). 글꼴의 `─`는 글자 폭보다 짧게 그려져 칸 사이가 끊긴다.
 * 1998 화면처럼 선이 이어지도록 글자 대신 칸 안에 얇은 사각형으로 긋는다.
 */
interface BoxArms {
  up?: boolean;
  down?: boolean;
  left?: boolean;
  right?: boolean;
}
export const BOX_ARMS: Readonly<Record<string, BoxArms>> = {
  '─': { left: true, right: true },
  '│': { up: true, down: true },
  '┌': { right: true, down: true },
  '┐': { left: true, down: true },
  '└': { right: true, up: true },
  '┘': { left: true, up: true },
  '├': { up: true, down: true, right: true },
  '┤': { up: true, down: true, left: true },
  '┬': { left: true, right: true, down: true },
  '┴': { left: true, right: true, up: true },
  '┼': { up: true, down: true, left: true, right: true },
};

export function cellsToDrawOps(rows: Cell[][], theme: Theme, m: Metrics, cursor: { row: number; col: number } | null): DrawOp[] {
  const pal = PALETTES[theme];
  const ops: DrawOp[] = [{ op: 'rect', x: 0, y: 0, w: COLS * m.cellW, h: ROWS * m.cellH, color: pal[0]! }];
  rows.forEach((line, r) => {
    const y = r * m.cellH;
    const fgOps: DrawOp[] = [];
    // 같은 배경색이 이어지는 칸은 사각형 하나로 칠한다(칸 사이 이음매가 생기지 않게).
    let run: { x: number; w: number; color: string } | null = null;
    const flush = () => {
      if (run) ops.push({ op: 'rect', x: run.x, y, w: run.w, h: m.cellH, color: run.color });
      run = null;
    };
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
      const w = span * m.cellW;
      if (bg !== 0) {
        const color = pal[bg]!;
        if (run && run.color === color && run.x + run.w === x) run.w += w;
        else {
          flush();
          run = { x, w, color };
        }
      } else flush();
      const arms = BOX_ARMS[cell.ch];
      if (arms) {
        // 괘선: 칸 경계까지 닿는 얇은 사각형. 이웃 칸의 선과 정확히 만난다.
        const t = Math.max(1, Math.round(m.cellH * 0.09));
        const midY = y + Math.round((m.cellH - t) / 2);
        const midX = x + Math.round((w - t) / 2);
        if (arms.left) fgOps.push({ op: 'rect', x, y: midY, w: w / 2 + t / 2, h: t, color: pal[fg]! });
        if (arms.right) fgOps.push({ op: 'rect', x: x + w / 2 - t / 2, y: midY, w: w / 2 + t / 2, h: t, color: pal[fg]! });
        if (arms.up) fgOps.push({ op: 'rect', x: midX, y, w: t, h: m.cellH / 2 + t / 2, color: pal[fg]! });
        if (arms.down) fgOps.push({ op: 'rect', x: midX, y: y + m.cellH / 2 - t / 2, w: t, h: m.cellH / 2 + t / 2, color: pal[fg]! });
      } else if (cell.ch !== ' ' && cell.ch !== '')
        fgOps.push({ op: 'text', x, y: y + m.baseline, ch: cell.ch, maxWidth: w, wide, color: pal[fg]! });
      if (cell.underline) fgOps.push({ op: 'line', x, y: y + m.cellH - 2, w, color: pal[fg]! });
    }
    flush();
    ops.push(...fgOps);
  });
  return ops;
}

/**
 * 전각 글자를 두 칸 상자에 맞추는 방법. 1998년 한글 단말기 글꼴(16×16)은 한글이 영문 두 칸을
 * 꽉 채웠다. 요즘 글꼴은 한글이 두 칸보다 좁아 음절 사이가 벌어지므로 가로로 늘려 맞춘다.
 * - 글자 폭이 한 칸의 1.2배 이상(한글·한자): 상자의 94%가 되게 가로 배율을 준다(최대 1.8배).
 * - 그보다 좁은 기호(·, ㈜ 일부 글꼴 등): 늘리지 않고 상자 가운데에 둔다.
 * 돌려주는 값: 글자를 그릴 x 이동량과 가로 배율.
 */
export function fitWide(glyphW: number, boxW: number, cellW: number): { dx: number; scaleX: number } {
  if (!(glyphW > 0)) return { dx: 0, scaleX: 1 };
  // 한글·한자 글리프는 글꼴에 따라 한 칸 폭의 0.9~1.2배다. 0.9배부터 늘려 두 칸을 채운다.
  // 그보다 좁은 기호(·, ㈜ 일부 글꼴)는 늘리지 않고 가운데에 둔다.
  if (glyphW >= cellW * 0.9) {
    const scaleX = Math.min(1.8, (boxW * 0.94) / glyphW);
    return { dx: (boxW - glyphW * scaleX) / 2, scaleX };
  }
  return { dx: Math.max(0, (boxW - glyphW) / 2), scaleX: 1 };
}
