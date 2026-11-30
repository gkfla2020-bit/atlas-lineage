/**
 * telnet 접속(1990년대 PC통신이 모뎀에서 옮겨 간 바로 그 길).
 * 접속하면 IAC WILL ECHO, IAC WILL SGA, IAC DO NAWS를 보내 문자 모드로 바꾸고,
 * 들어오는 바이트에서 IAC 협상을 걷어 낸 뒤 UTF-8로 풀어 BbsConnection에 넘긴다.
 */
import net from 'node:net';
import { StringDecoder } from 'node:string_decoder';
import { BbsConnection, type ConnectionOptions } from './connection';
import { REFUSAL_LINE, type AdmissionController } from './limits';

const IAC = 255;
const SB = 250;
const SE = 240;
const WILL = 251;
const DO = 253;
const DONT = 254;
const ECHO = 1;
const SGA = 3;
const NAWS = 31;

/** IAC 협상을 걷어 내는 상태 기계. NAWS(창 크기)를 알려 준다. */
export class TelnetFilter {
  private state: 'data' | 'iac' | 'opt' | 'sb' | 'sb-iac' = 'data';
  private sb: number[] = [];

  constructor(private onSize: (cols: number, rows: number) => void) {}

  feed(buf: Buffer): Buffer {
    const out: number[] = [];
    for (const b of buf) {
      switch (this.state) {
        case 'data':
          if (b === IAC) this.state = 'iac';
          else out.push(b);
          break;
        case 'iac':
          if (b === IAC) {
            out.push(IAC);
            this.state = 'data';
          } else if (b === SB) {
            this.sb = [];
            this.state = 'sb';
          } else if (b >= WILL && b <= DONT) this.state = 'opt'; // WILL/WONT/DO/DONT + 옵션 1바이트
          else this.state = 'data';
          break;
        case 'opt':
          this.state = 'data';
          break;
        case 'sb':
          if (b === IAC) this.state = 'sb-iac';
          else this.sb.push(b);
          break;
        case 'sb-iac':
          if (b === SE) {
            const s = this.sb;
            if (s[0] === NAWS && s.length >= 5) this.onSize((s[1]! << 8) | s[2]!, (s[3]! << 8) | s[4]!);
            this.state = 'data';
          } else {
            if (b === IAC) this.sb.push(IAC);
            this.state = 'sb';
          }
          break;
      }
    }
    return Buffer.from(out);
  }
}

export function startTelnet(port: number, host: string, base: Omit<ConnectionOptions, 'transport'>, admission: AdmissionController) {
  const server = net.createServer((sock) => {
    const ticket = admission.admit(sock.remoteAddress ?? '');
    if (!ticket.ok) {
      sock.on('error', () => {});
      sock.end(REFUSAL_LINE);
      return;
    }
    sock.setNoDelay(true);
    sock.write(Buffer.from([IAC, WILL, ECHO, IAC, WILL, SGA, IAC, DO, NAWS, IAC, DONT, 34 /* LINEMODE */]));
    const conn = new BbsConnection(
      (s) => {
        if (!sock.destroyed) sock.write(s.replace(/\n/g, '\r\n').replace(/\r\r\n/g, '\r\n'));
      },
      () => sock.end(),
      { ...base, transport: 'telnet' },
    );
    const filter = new TelnetFilter((cols, rows) => conn.resize(cols, rows));
    const decoder = new StringDecoder('utf8');
    sock.on('data', (buffer) => conn.input(decoder.write(filter.feed(buffer))));
    let closed = false;
    const done = () => {
      if (closed) return;
      closed = true;
      ticket.release();
      conn.close();
    };
    sock.on('close', done);
    sock.on('error', done);
    conn.start();
  });
  return new Promise<net.Server>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve(server));
  });
}

