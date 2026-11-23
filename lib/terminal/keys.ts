/**
 * 진짜 터미널에서 오는 바이트(UTF-8 글자열)를 키로 바꾼다. SSH·telnet이 함께 쓴다.
 * Enter는 CR, CR LF, CR NUL, LF 어느 것이 와도 한 번. 화살표·PgUp/PgDn·F2는 VT100/xterm 시퀀스.
 */
export type Key =
  | { k: 'text'; text: string }
  | { k: 'enter' }
  | { k: 'backspace' }
  | { k: 'up' }
  | { k: 'down' }
  | { k: 'pgup' }
  | { k: 'pgdn' }
  | { k: 'f2' }
  | { k: 'esc' }
  | { k: 'ctrl-c' }
  | { k: 'ctrl-d' }
  | { k: 'ctrl-l' };

const SEQS: [string, Key][] = [
  ['\x1b[A', { k: 'up' }],
  ['\x1bOA', { k: 'up' }],
  ['\x1b[B', { k: 'down' }],
  ['\x1bOB', { k: 'down' }],
  ['\x1b[5~', { k: 'pgup' }],
  ['\x1b[6~', { k: 'pgdn' }],
  ['\x1bOQ', { k: 'f2' }],
  ['\x1b[12~', { k: 'f2' }],
  ['\x1b[1;2Q', { k: 'f2' }],
];

export class KeyDecoder {
  private lastCR = false;

  feed(chunk: string): Key[] {
    const out: Key[] = [];
    let text = '';
    const flush = () => {
      if (text) out.push({ k: 'text', text });
      text = '';
    };
    for (let i = 0; i < chunk.length; i++) {
      const ch = chunk[i]!;
      const code = ch.charCodeAt(0);
      if (this.lastCR && (ch === '\n' || ch === '\0')) {
        this.lastCR = false;
        continue;
      }
      this.lastCR = false;
      if (ch === '\r' || ch === '\n') {
        flush();
        out.push({ k: 'enter' });
        this.lastCR = ch === '\r';
        continue;
      }
      if (code === 0x7f || code === 0x08) {
        flush();
        out.push({ k: 'backspace' });
        continue;
      }
      if (code === 0x03 || code === 0x04 || code === 0x0c) {
        flush();
        out.push({ k: code === 0x03 ? 'ctrl-c' : code === 0x04 ? 'ctrl-d' : 'ctrl-l' });
        continue;
      }
      if (ch === '\x1b') {
        flush();
        const rest = chunk.slice(i);
        const hit = SEQS.find(([s]) => rest.startsWith(s));
        if (hit) {
          out.push(hit[1]);
          i += hit[0].length - 1;
          continue;
        }
        // 모르는 CSI/SS3 시퀀스는 통째로 버린다. 홀로 온 ESC는 esc 키.
        const m = /^\x1b(?:\[[0-9;?]*[@-~]|O.)/.exec(rest);
        if (m) {
          i += m[0].length - 1;
          continue;
        }
        out.push({ k: 'esc' });
        continue;
      }
      if (code < 0x20) continue; // 그 밖의 제어문자
      text += ch;
    }
    flush();
    return out;
  }
}
