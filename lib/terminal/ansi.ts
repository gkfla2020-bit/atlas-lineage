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
 *
 * 2400bps 연출을 위해 글자 하나씩 쓸 수 있다: tokenize()로 토큰(ESC 시퀀스 하나 또는 글자 하나)을
 * 만들고 AnsiWriter.feed()로 하나씩 넣는다. ESC 시퀀스는 쪼개지지 않는다.
 */
import { DEFAULT_BG, DEFAULT_FG, type Color, type Grid } from './grid';

const SEQ = /\x1b\[([0-9;]*)([@-~])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-Z\\-_]/g;
const SEQ_ONE = /^(?:\x1b\[([0-9;]*)([@-~])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-Z\\-_])$/;

/** ESC 시퀀스는 통째로, 나머지는 코드포인트 하나씩. */
export function tokenize(text: string): string[] {
  const out: string[] = [];
  let last = 0;
  SEQ.lastIndex = 0;
  for (let m = SEQ.exec(text); m; m = SEQ.exec(text)) {
    for (const ch of text.slice(last, m.index)) out.push(ch);
    out.push(m[0]);
    last = SEQ.lastIndex;
  }
  for (const ch of text.slice(last)) out.push(ch);
  return out;
}

/** 화면에 글자로 보이는 토큰인가(전송 속도 계산용). */
export const isVisibleToken = (tok: string) => tok.charCodeAt(0) !== 0x1b;

export class AnsiWriter {
  private boldRaised = false;
  constructor(private grid: Grid) {}

  feed(tok: string): void {
    if (tok.charCodeAt(0) !== 0x1b) {
      this.grid.write(tok);
      return;
    }
    const m = SEQ_ONE.exec(tok);
    if (m && m[2] === 'm') this.sgr(m[1] ?? '');
  }

  reset(): void {
    this.grid.resetAttr();
    this.boldRaised = false;
  }

  private sgr(params: string) {
    const grid = this.grid;
    const codes = params === '' ? [0] : params.split(';').map((p) => (p === '' ? 0 : Number(p)));
    for (let n of codes) {
      if (n >= 90 && n <= 97) n -= 60;
      if (n >= 100 && n <= 107) n -= 60;
      if (n === 0) this.reset();
      else if (n === 1) {
        if (grid.attr.fg === DEFAULT_FG) {
          grid.setAttr({ fg: 3 });
          this.boldRaised = true;
        }
      } else if (n === 22) {
        if (this.boldRaised) grid.setAttr({ fg: DEFAULT_FG });
        this.boldRaised = false;
      } else if (n === 4) grid.setAttr({ underline: true });
      else if (n === 24) grid.setAttr({ underline: false });
      else if (n === 7) grid.setAttr({ inverse: true });
      else if (n === 27) grid.setAttr({ inverse: false });
      else if (n >= 30 && n <= 37) {
        grid.setAttr({ fg: (n - 30) as Color });
        this.boldRaised = false;
      } else if (n === 39) {
        grid.setAttr({ fg: DEFAULT_FG });
        this.boldRaised = false;
      } else if (n >= 40 && n <= 47) grid.setAttr({ bg: (n - 40) as Color });
      else if (n === 49) grid.setAttr({ bg: DEFAULT_BG });
      // 2(흐리게)와 그 밖의 코드는 무시
    }
  }
}

/** ANSI 문자열을 그리드에 쓴다(줄바꿈은 붙이지 않는다). 끝나면 속성을 초기화한다. */
export function writeAnsi(grid: Grid, text: string): void {
  const w = new AnsiWriter(grid);
  for (const tok of tokenize(text)) w.feed(tok);
  w.reset();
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
