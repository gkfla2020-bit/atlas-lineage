/**
 * SSH 접속(오늘 심사위원 PC에 이미 있는 클라이언트로 들어오는 길): `ssh -p 1998 guest@127.0.0.1`.
 * - 손님 계정: 비밀번호 없이(none·password·keyboard-interactive 모두 통과) 들어온다.
 * - 셸(shell) 요청만 받는다. exec·subsystem(SFTP)·포워딩·에이전트·X11은 거절한다. 운영체제 셸은 절대 열지 않는다.
 * - 호스트 키는 처음 실행할 때 .bbs/에 만들고(권한 600) 커밋하지 않는다.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import ssh2 from 'ssh2';
import { BbsConnection, type ConnectionOptions } from './connection';
import type { AdmissionController } from './limits';
import { DEFAULT_LIMITS } from './limits';

const { Server, utils } = ssh2;

/**
 * ssh2가 만든 ed25519 키 중 약 0.5%(3000개 중 16개 측정)는 같은 라이브러리가 다시 읽지 못한다
 * ("Malformed OpenSSH private key"). 읽히는 키가 나올 때까지 다시 만든다.
 */
export function generateReadableKey(): string {
  for (let i = 0; i < 50; i++) {
    const k = utils.generateKeyPairSync('ed25519');
    if (!(utils.parseKey(k.private) instanceof Error)) return k.private;
  }
  throw new Error('could not generate a readable SSH host key');
}

export function hostKey(dir: string): Buffer {
  const file = join(dir, 'host_ed25519');
  // 이전 실행이 남긴 읽을 수 없는 키도 새로 만든다.
  if (!existsSync(file) || utils.parseKey(readFileSync(file)) instanceof Error) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    writeFileSync(file, generateReadableKey(), { mode: 0o600 });
    chmodSync(file, 0o600);
  }
  return readFileSync(file);
}

export function startSsh(port: number, host: string, keyDir: string, base: Omit<ConnectionOptions, 'transport'>, admission: AdmissionController) {
  const server = new Server({ hostKeys: [hostKey(keyDir)], banner: 'ATLAS Lineage BBS - guest access, no password needed.\r\n' }, (client, info) => {
    const ticket = admission.admit(info.ip);
    if (!ticket.ok) {
      client.on('error', () => {});
      client.end();
      return;
    }
    const timers = base.timers ?? {
      setTimeout: (handler: () => void, ms: number) => setTimeout(handler, ms),
      clearTimeout: (handle: unknown) => clearTimeout(handle as ReturnType<typeof setTimeout>),
    };
    let beforeShell: unknown | null = timers.setTimeout(() => client.end(), base.beforeShellMs ?? DEFAULT_LIMITS.beforeShellMs);
    const clearBeforeShell = () => {
      if (beforeShell === null) return;
      timers.clearTimeout(beforeShell);
      beforeShell = null;
    };
    const release = () => {
      clearBeforeShell();
      ticket.release();
    };
    client.on('end', release);
    client.on('close', release);
    client.on('error', release);
    client.on('authentication', (ctx) => {
      if (ctx.method === 'none' || ctx.method === 'password' || ctx.method === 'keyboard-interactive') return ctx.accept();
      return ctx.reject(['none', 'password', 'keyboard-interactive']);
    });
    client.on('ready', () => {
      client.on('session', (accept) => {
        const session = accept();
        let cols = 80;
        let rows = 25;
        let conn: BbsConnection | null = null;
        session.on('pty', (ok, _reject, info) => {
          cols = info.cols;
          rows = info.rows;
          ok?.();
        });
        session.on('window-change', (ok, _reject, info) => {
          ok?.();
          conn?.resize(info.cols, info.rows);
        });
        session.on('env', (ok) => ok?.());
        session.on('exec', (_a, reject) => reject?.());
        session.on('subsystem', (_a, reject) => reject?.());
        session.on('auth-agent', (_a, reject) => reject?.());
        session.on('x11', (_a, reject) => reject?.());
        session.on('shell', (ok) => {
          clearBeforeShell();
          const ch = ok();
          const dec = new StringDecoder('utf8');
          conn = new BbsConnection(
            (s) => {
              if (ch.writable) ch.write(s.replace(/\n/g, '\r\n').replace(/\r\r\n/g, '\r\n'));
            },
            () => {
              try {
                ch.exit(0);
                ch.end();
              } catch {
                /* 이미 닫힘 */
              }
            },
            { ...base, transport: 'ssh' },
          );
          ch.on('data', (d: Buffer) => conn!.input(dec.write(d)));
          ch.on('close', () => {
            conn?.close();
          });
          conn.start();
          conn.resize(cols, rows);
        });
      });
      client.on('tcpip', (_a, reject) => reject?.());
      client.on('request', (_a, reject) => reject?.());
    });
    client.on('error', () => {
      /* 접속자 끊김 */
    });
  });
  return new Promise<InstanceType<typeof Server>>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve(server));
  });
}
