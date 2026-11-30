/**
 * 80×25 고정 문자 그리드. DOM이 없어 웹·테스트(이후 SSH/telnet)가 같은 화면 상태를 쓴다.
 *
 * - 셀: 글자 1개 + 전경/배경 8색(0–7) + 반전 + 밑줄. 전각 글자는 두 칸을 쓰고 둘째 칸은 `wideTail`.
 * - 커서: 0-based (row, col). 80번째 칸을 채우면 다음 글자가 올 때 줄을 넘긴다(지연 줄바꿈).
 * - 전각 글자가 마지막 칸(col 79)에 걸리면 그 칸을 빈칸으로 두고 다음 줄에 쓴다.
 * - 맨 아래 줄에서 줄을 바꾸면 맨 위 줄이 스크롤백으로 가고, 스크롤백은 500줄까지만 남긴다.
 * - 스크롤 영역(DECSTBM, spec 06): 영역의 아래 줄에서 줄을 바꾸면 영역 안만 한 줄 올라간다.
 *   영역 밖(상태줄·기능키 줄)은 그대로 남는다. 영역 밖의 맨 아래 줄에서는 줄을 바꿔도 스크롤하지 않는다.
 * - 입력 문자열은 `sanitizeForGrid`를 거친 것이어야 한다(write가 다시 한 번 거른다).
 */
import { cp949Width, sanitizeForGrid } from '@/lib/text/cp949';

export const COLS = 80;
export const ROWS = 25;
export const SCROLLBACK_MAX = 500;

/** 8색 번호(ANSI 순서): 0 검정 1 빨강 2 초록 3 노랑 4 파랑 5 자홍 6 청록 7 흰색. */
export type Color = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const DEFAULT_FG: Color = 7;
export const DEFAULT_BG: Color = 0;

export interface Attr {
  fg: Color;
  bg: Color;
  inverse: boolean;
  underline: boolean;
}

export interface Cell extends Attr {
  ch: string;
  /** 전각 글자의 둘째 칸. 그리지 않는다. */
  wideTail: boolean;
}

export const defaultAttr = (): Attr => ({ fg: DEFAULT_FG, bg: DEFAULT_BG, inverse: false, underline: false });

function blankCell(a: Attr = defaultAttr()): Cell {
  return { ch: ' ', fg: a.fg, bg: a.bg, inverse: false, underline: false, wideTail: false };
}
function blankRow(): Cell[] {
  return Array.from({ length: COLS }, () => blankCell());
}

export class Grid {
  readonly cols = COLS;
  readonly rows = ROWS;
  private screen: Cell[][] = Array.from({ length: ROWS }, blankRow);
  private back: Cell[][] = [];
  row = 0;
  col = 0;
  attr: Attr = defaultAttr();
  /** 0 = 맨 아래(현재 화면). n = 스크롤백으로 n줄 올려 본 상태. */
  viewOffset = 0;
  /** 스크롤 영역(0-based, 양끝 포함). 기본은 화면 전체. */
  top = 0;
  bottom = ROWS - 1;
  private saved: { row: number; col: number; attr: Attr } | null = null;

  get scrollbackLength(): number {
    return this.back.length;
  }

  moveTo(row: number, col: number): void {
    this.row = Math.max(0, Math.min(ROWS - 1, Math.trunc(row)));
    this.col = Math.max(0, Math.min(COLS - 1, Math.trunc(col)));
  }

  /**
   * 스크롤 영역을 정한다(DECSTBM). VT100처럼 커서를 맨 앞(0,0)으로 옮긴다.
   * 잘못된 범위(위가 아래보다 크거나 같음)는 화면 전체로 되돌린다.
   */
  setScrollRegion(top: number, bottom: number): void {
    const t = Math.max(0, Math.min(ROWS - 1, Math.trunc(top)));
    const b = Math.max(0, Math.min(ROWS - 1, Math.trunc(bottom)));
    if (t >= b) {
      this.top = 0;
      this.bottom = ROWS - 1;
    } else {
      this.top = t;
      this.bottom = b;
    }
    this.row = 0;
    this.col = 0;
  }

  /** 스크롤 영역이 화면 전체인가. */
  get fullRegion(): boolean {
    return this.top === 0 && this.bottom === ROWS - 1;
  }

  /** 커서와 속성을 저장한다(ESC 7). */
  saveCursor(): void {
    this.saved = { row: this.row, col: this.col, attr: { ...this.attr } };
  }

  /** 저장한 커서와 속성으로 돌아간다(ESC 8). 저장한 적이 없으면 맨 앞, 기본 속성. */
  restoreCursor(): void {
    const s = this.saved ?? { row: 0, col: 0, attr: defaultAttr() };
    this.row = s.row;
    this.col = s.col;
    this.attr = { ...s.attr };
  }

  /** 한 줄 전체를 빈칸으로(영역과 상관없이). */
  blankLine(row: number): void {
    if (row < 0 || row >= ROWS) return;
    this.screen[row] = blankRow();
  }

  setAttr(a: Partial<Attr>): void {
    this.attr = { ...this.attr, ...a };
  }

  resetAttr(): void {
    this.attr = defaultAttr();
  }

  /** 글자를 쓴다. `\n`은 줄바꿈(맨 앞으로), `\r`은 맨 앞으로, `\b`는 지우며 한 글자 뒤로. */
  write(text: string): void {
    this.viewOffset = 0;
    for (const ch of sanitizeForGrid(text)) {
      if (ch === '\n') this.newline();
      else if (ch === '\r') this.carriageReturn();
      else if (ch === '\b') this.backspace();
      else this.put(ch);
    }
  }

  private put(ch: string): void {
    const w = cp949Width(ch);
    if (w <= 0) return;
    if (this.col >= COLS) this.wrap();
    if (w === 2 && this.col === COLS - 1) {
      this.screen[this.row]![this.col] = blankCell(this.attr);
      this.wrap();
    }
    const line = this.screen[this.row]!;
    // 전각 글자의 한쪽만 덮어쓰면 남은 쪽을 지운다.
    const here = line[this.col]!;
    if (here.wideTail && this.col > 0) line[this.col - 1] = blankCell();
    if (w === 1 && this.col + 1 < COLS && line[this.col + 1]!.wideTail) line[this.col + 1] = blankCell();
    line[this.col] = { ch, ...this.attr, wideTail: false };
    if (w === 2) {
      if (this.col + 2 < COLS && line[this.col + 2]!.wideTail) line[this.col + 2] = blankCell();
      line[this.col + 1] = { ch: '', ...this.attr, wideTail: true };
    }
    this.col += w;
  }

  private wrap(): void {
    this.col = 0;
    this.lineFeed();
  }

  private lineFeed(): void {
    if (this.row !== this.bottom) {
      // 영역 위·안: 한 줄 아래로. 영역 밖의 맨 아래 줄에서는 움직이지 않는다(VT100).
      if (this.row < ROWS - 1) this.row++;
      return;
    }
    // 영역의 아래 줄: 영역 안만 한 줄 올린다. 영역 맨 위 줄은 스크롤백으로 간다.
    const gone = this.screen.splice(this.top, 1)[0]!;
    this.back.push(gone);
    if (this.back.length > SCROLLBACK_MAX) this.back.splice(0, this.back.length - SCROLLBACK_MAX);
    this.screen.splice(this.bottom, 0, blankRow());
  }

  newline(): void {
    this.col = 0;
    this.lineFeed();
  }

  carriageReturn(): void {
    this.col = 0;
  }

  /** 지우는 백스페이스. 줄 맨 앞에서는 아무 일도 하지 않는다. 전각 글자는 두 칸을 함께 지운다. */
  backspace(): void {
    if (this.col <= 0) return;
    let c = Math.min(this.col, COLS) - 1;
    const line = this.screen[this.row]!;
    if (line[c]!.wideTail && c > 0) {
      line[c] = blankCell();
      c--;
    }
    line[c] = blankCell();
    this.col = c;
  }

  /** 커서 줄의 커서부터 끝까지 지운다(입력 줄 다시 그리기용). */
  clearToEol(): void {
    const line = this.screen[this.row]!;
    for (let c = Math.min(this.col, COLS); c < COLS; c++) line[c] = blankCell();
  }

  /**
   * 화면을 지우고 커서를 맨 앞으로. 스크롤백은 남긴다.
   * 스크롤 영역이 화면 전체가 아니면 영역 안만 지우고 커서를 영역의 맨 위 줄로 옮긴다
   * (상태줄·기능키 줄은 남는다, spec 06 요구 3.3).
   */
  clear(): void {
    if (this.fullRegion) this.screen = Array.from({ length: ROWS }, blankRow);
    else for (let r = this.top; r <= this.bottom; r++) this.screen[r] = blankRow();
    this.row = this.top;
    this.col = 0;
    this.viewOffset = 0;
  }

  /** 스크롤백 보기. 양수 = 위로. 새 출력이 오면 맨 아래로 돌아온다. */
  scrollView(delta: number): void {
    this.viewOffset = Math.max(0, Math.min(this.back.length, this.viewOffset + Math.trunc(delta)));
  }

  /** 지금 보이는 25줄(스크롤백 보기 반영). */
  visibleRows(): Cell[][] {
    if (this.viewOffset === 0) return this.screen;
    if (this.fullRegion) {
      const all = [...this.back, ...this.screen];
      const end = all.length - this.viewOffset;
      return all.slice(end - ROWS, end);
    }
    // 스크롤 영역이 있으면 영역 안만 스크롤백을 보여 주고, 영역 밖 줄(상태줄·기능키 줄)은 그대로 둔다.
    const height = this.bottom - this.top + 1;
    const inner = [...this.back, ...this.screen.slice(this.top, this.bottom + 1)];
    const end = inner.length - this.viewOffset;
    const win = inner.slice(Math.max(0, end - height), end);
    while (win.length < height) win.unshift(blankRow());
    return [...this.screen.slice(0, this.top), ...win, ...this.screen.slice(this.bottom + 1)];
  }

  cellAt(row: number, col: number): Cell {
    return this.screen[row]![col]!;
  }

  static rowText(row: Cell[]): string {
    return row
      .filter((c) => !c.wideTail)
      .map((c) => c.ch)
      .join('')
      .replace(/\s+$/, '');
  }

  /** 현재 화면 25줄(오른쪽 공백 제거). 스냅샷 기준. */
  toText(): string {
    return this.screen.map(Grid.rowText).join('\n');
  }

  /** 스크롤백 전체(오래된 줄부터). */
  scrollbackText(): string {
    return this.back.map(Grid.rowText).join('\n');
  }

  /** 스크롤백 + 현재 화면에서 끝 쪽 빈 줄을 뺀 전체 기록. */
  transcript(): string {
    return [...this.back, ...this.screen].map(Grid.rowText).join('\n').replace(/\n+$/, '');
  }

  /** 기본 속성이 아닌 셀 묶음 요약: `r<행> c<시작>-<끝> fg=<n> bg=<n> inv ul`. */
  toAttrDump(): string {
    const out: string[] = [];
    this.screen.forEach((line, r) => {
      let start = -1;
      let key = '';
      const flush = (end: number) => {
        if (start >= 0 && key) out.push(`r${r} c${start}-${end} ${key}`);
      };
      line.forEach((c, i) => {
        const k =
          c.fg === DEFAULT_FG && c.bg === DEFAULT_BG && !c.inverse && !c.underline
            ? ''
            : `fg=${c.fg} bg=${c.bg}${c.inverse ? ' inv' : ''}${c.underline ? ' ul' : ''}`;
        if (k !== key) {
          flush(i - 1);
          start = i;
          key = k;
        }
      });
      flush(COLS - 1);
    });
    return out.join('\n');
  }
}
