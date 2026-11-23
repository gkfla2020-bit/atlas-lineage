/**
 * 80×25 그리드를 진짜 터미널(SSH·telnet 접속자)의 화면으로 옮기는 VT100/ANSI 출력기.
 * 앞 화면과 달라진 칸만 커서 이동(CSI 행;열 H) + 색(SGR) + 글자로 보낸다.
 *
 * - 기본 전경(7)·배경(0)은 39/49(사용자 터미널의 기본색)로, 나머지는 8색 30–37/40–47로 보낸다.
 * - 한글처럼 유니코드에서도 2칸인 글자는 터미널도 2칸으로 그린다. '·' 같은 CP949 전각이지만
 *   유니코드 폭이 모호한 글자는 터미널마다 1칸·2칸이 다르므로, 그 뒤에 열 위치(CSI 열 G)를 다시 지정해
 *   어느 쪽이든 다음 글자가 제자리에 오게 한다.
 * - 글자는 UTF-8로 보낸다(요즘 터미널 기본). 폭 계산은 화면과 같은 CP949 규칙을 쓴다.
 */
import { unicodeWidth } from '@/lib/text/width';
import { COLS, ROWS, DEFAULT_BG, DEFAULT_FG, type Cell, type Grid } from './grid';

const CSI = '\x1b[';

function sgr(c: Cell): string {
  const codes = ['0'];
  if (c.inverse) codes.push('7');
  if (c.underline) codes.push('4');
  if (c.fg !== DEFAULT_FG) codes.push(String(30 + c.fg));
  if (c.bg !== DEFAULT_BG) codes.push(String(40 + c.bg));
  return `${CSI}${codes.join(';')}m`;
}

const sig = (c: Cell) => `${c.ch}\u0000${c.fg}${c.bg}${c.inverse ? 1 : 0}${c.underline ? 1 : 0}${c.wideTail ? 1 : 0}`;

export class VtRenderer {
  private prev: string[][] | null = null;
  private lastCursor = '';

  /** 다음 render()가 화면 전체를 다시 그리게 한다(접속 직후·창 크기 변경 뒤). */
  invalidate(): void {
    this.prev = null;
    this.lastCursor = '';
  }

  render(grid: Grid): string {
    const rows = grid.visibleRows();
    let out = '';
    const full = this.prev === null;
    if (full) out += `${CSI}0m${CSI}2J${CSI}H`;
    const next: string[][] = [];
    let attr = '';
    for (let r = 0; r < ROWS; r++) {
      const row = rows[r]!;
      const sigs = row.map(sig);
      next.push(sigs);
      let c = 0;
      while (c < COLS) {
        if (!full && this.prev![r]![c] === sigs[c]) {
          c++;
          continue;
        }
        // 달라진 칸부터 같은 줄의 연속 구간을 쓴다. 전각 꼬리에서 시작하면 머리부터 다시 쓴다.
        let start = c;
        if (row[start]!.wideTail && start > 0) start--;
        out += `${CSI}${r + 1};${start + 1}H`;
        attr = '';
        let k = start;
        while (k < COLS && (full || this.prev![r]![k] !== sigs[k] || row[k]!.wideTail)) {
          const cell = row[k]!;
          if (cell.wideTail) {
            k++;
            continue;
          }
          const a = sgr(cell);
          if (a !== attr) {
            out += a;
            attr = a;
          }
          const wide = k + 1 < COLS && row[k + 1]!.wideTail;
          if (wide && unicodeWidth(cell.ch) !== 2) {
            // 폭이 모호한 글자: 둘째 칸을 먼저 지우고, 글자를 쓰고, 다음 칸으로 커서를 옮긴다.
            // 터미널이 1칸으로 그리든 2칸으로 그리든 화면이 같아진다.
            out += `${CSI}${k + 2}G ${CSI}${k + 1}G${cell.ch}${CSI}${k + 3}G`;
          } else out += cell.ch === '' ? ' ' : cell.ch;
          k += wide ? 2 : 1;
        }
        c = k;
      }
    }
    if (attr || full) out += `${CSI}0m`;
    this.prev = next;
    const cursor = grid.viewOffset === 0 ? `${CSI}${Math.min(grid.row, ROWS - 1) + 1};${Math.min(grid.col, COLS - 1) + 1}H${CSI}?25h` : `${CSI}?25l`;
    if (out || cursor !== this.lastCursor) {
      out += cursor;
      this.lastCursor = cursor;
    }
    return out;
  }
}
