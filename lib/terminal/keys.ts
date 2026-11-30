/**
 * 진짜 터미널에서 오는 바이트(UTF-8 글자열)를 키로 바꾼다. SSH·telnet이 함께 쓴다.
 * Enter는 CR, CR LF, CR NUL, LF 어느 것이 와도 한 번. 화살표·PgUp/PgDn·기능키는 VT100/xterm 시퀀스.
 * 기능키(spec 06 요구 4.1): F1–F4는 SS3(ESC O P…S)와 CSI(ESC [ 11~…14~), F5·F6·F10은 CSI 15~·17~·21~.
 * 리눅스 콘솔의 ESC [ [ A…E(F1–F5)도 받는다.
 */
import type { FKey } from './frame';

export type Key =
  | { k: 'text'; text: string }
  | { k: 'enter' }
  | { k: 'backspace' }
  | { k: 'up' }
  | { k: 'down' }
  | { k: 'pgup' }
  | { k: 'pgdn' }
  | { k: 'fkey'; key: FKey }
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
  ['\x1bOP', { k: 'fkey', key: 'F1' }],
  ['\x1bOQ', { k: 'fkey', key: 'F2' }],
  ['\x1bOR', { k: 'fkey', key: 'F3' }],
  ['\x1bOS', { k: 'fkey', key: 'F4' }],
  ['\x1b[11~', { k: 'fkey', key: 'F1' }],
  ['\x1b[12~', { k: 'fkey', key: 'F2' }],
  ['\x1b[13~', { k: 'fkey', key: 'F3' }],
  ['\x1b[14~', { k: 'fkey', key: 'F4' }],
  ['\x1b[15~', { k: 'fkey', key: 'F5' }],
  ['\x1b[17~', { k: 'fkey', key: 'F6' }],
  ['\x1b[21~', { k: 'fkey', key: 'F10' }],
  ['\x1b[1;2Q', { k: 'fkey', key: 'F2' }],
  ['\x1b[[A', { k: 'fkey', key: 'F1' }],
  ['\x1b[[B', { k: 'fkey', key: 'F2' }],
  ['\x1b[[C', { k: 'fkey', key: 'F3' }],
  ['\x1b[[D', { k: 'fkey', key: 'F4' }],
  ['\x1b[[E', { k: 'fkey', key: 'F5' }],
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
