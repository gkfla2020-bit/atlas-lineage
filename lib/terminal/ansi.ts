/**
 * 엔진이 내는 ANSI 문자열을 그리드 셀 속성으로 옮긴다.
 *
 * 지원하는 SGR: 0(초기화) 4/24(밑줄) 7/27(반전) 30–37/39(전경) 40–47/49(배경).
 * 8색 규칙으로 맞추는 것:
 * - 90–97(밝은 전경)은 30–37로, 100–107은 40–47로 맞춘다.
 * - 1(굵게)은 기본 전경(7)일 때 3(노랑 = 강조)으로 바꾸고, 22가 오면 되돌린다.
 *   1998년 단말기는 굵은 글꼴 대신 밝은 색으로 강조했다.
 * - 2(흐리게)는 무시한다. 흐린 글자는 읽기 어렵다(steering: retro-ux-accessibility).
 * OSC 8 링크는 지우고 보이는 글자만 남긴다. 그 밖의 ESC 시퀀스는 버린다.
 */
import { DEFAULT_BG, DEFAULT_FG, type Color, type Grid } from './grid';

const SEQ = /\x1b\[([0-9;]*)([@-~])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-Z\\-_]/g;

function applySgr(grid: Grid, params: string, state: { boldRaised: boolean }) {
  const codes = params === '' ? [0] : params.split(';').map((p) => (p === '' ? 0 : Number(p)));
  for (let n of codes) {
    if (n >= 90 && n <= 97) n -= 60;
    if (n >= 100 && n <= 107) n -= 60;
    if (n === 0) {
      grid.resetAttr();
      state.boldRaised = false;
    } else if (n === 1) {
      if (grid.attr.fg === DEFAULT_FG) {
        grid.setAttr({ fg: 3 });
        state.boldRaised = true;
      }
    } else if (n === 22) {
      if (state.boldRaised) grid.setAttr({ fg: DEFAULT_FG });
      state.boldRaised = false;
    } else if (n === 4) grid.setAttr({ underline: true });
    else if (n === 24) grid.setAttr({ underline: false });
    else if (n === 7) grid.setAttr({ inverse: true });
    else if (n === 27) grid.setAttr({ inverse: false });
    else if (n >= 30 && n <= 37) {
      grid.setAttr({ fg: (n - 30) as Color });
      state.boldRaised = false;
    } else if (n === 39) {
      grid.setAttr({ fg: DEFAULT_FG });
      state.boldRaised = false;
    } else if (n >= 40 && n <= 47) grid.setAttr({ bg: (n - 40) as Color });
    else if (n === 49) grid.setAttr({ bg: DEFAULT_BG });
    // 2(흐리게)와 그 밖의 코드는 무시
  }
}

/** ANSI 문자열을 그리드에 쓴다(줄바꿈은 붙이지 않는다). 끝나면 속성을 초기화한다. */
export function writeAnsi(grid: Grid, text: string): void {
  const state = { boldRaised: false };
  let last = 0;
  SEQ.lastIndex = 0;
  for (let m = SEQ.exec(text); m; m = SEQ.exec(text)) {
    if (m.index > last) grid.write(text.slice(last, m.index));
    if (m[2] === 'm') applySgr(grid, m[1] ?? '', state);
    last = SEQ.lastIndex;
  }
  if (last < text.length) grid.write(text.slice(last));
  grid.resetAttr();
}

/** 줄 목록을 쓰고 줄마다 줄을 바꾼다. */
export function writeLines(grid: Grid, lines: string[]): void {
  for (const l of lines) {
    writeAnsi(grid, l);
    grid.newline();
  }
}

/** ESC 시퀀스를 모두 지운 보이는 글자(화면 읽기 프로그램용 미러). */
export function stripAnsi(text: string): string {
  return text.replace(SEQ, '');
}
