/**
 * 시험용 작은 VT 해석기: 원격 터미널이 우리 출력 바이트를 받았을 때 화면에 남는 글자를 재현한다.
 * 지원: CSI r;c H, CSI c G, CSI 2J, CSI m(무시), CSI ?25h/l(무시), 글자(유니코드 폭만큼 전진).
 */
import { unicodeWidth } from '@/lib/text/width';

export class VtScreen {
  rows: string[][];
  row = 0;
  col = 0;
  constructor(
    public cols = 80,
    public height = 25,
  ) {
    this.rows = Array.from({ length: height }, () => Array(cols).fill(' '));
  }
  feed(s: string) {
    const re = /\x1b\[([?0-9;]*)([A-Za-z])|\x1b\][^\x07]*\x07|([\s\S])/g;
    for (let m = re.exec(s); m; m = re.exec(s)) {
      if (m[2]) {
        const p = (m[1] ?? '').replace('?', '').split(';').map((x) => Number(x) || 0);
        if (m[2] === 'H') {
          this.row = Math.max(0, (p[0] || 1) - 1);
          this.col = Math.max(0, (p[1] || 1) - 1);
        } else if (m[2] === 'G') this.col = Math.max(0, (p[0] || 1) - 1);
        else if (m[2] === 'J' && p[0] === 2) this.rows = Array.from({ length: this.height }, () => Array(this.cols).fill(' '));
        continue;
      }
      const ch = m[3];
      if (!ch) continue;
      if (ch === '\r') {
        this.col = 0;
        continue;
      }
      if (ch === '\n') {
        this.row = Math.min(this.height - 1, this.row + 1);
        continue;
      }
      if (ch.charCodeAt(0) < 0x20) continue;
      const w = Math.max(1, unicodeWidth(ch));
      if (this.row < this.height && this.col < this.cols) {
        this.rows[this.row]![this.col] = ch;
        if (w === 2 && this.col + 1 < this.cols) this.rows[this.row]![this.col + 1] = '';
      }
      this.col += w;
    }
  }
  text(): string {
    return this.rows.map((r) => r.join('').replace(/\s+$/, '')).join('\n');
  }
}
