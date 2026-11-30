/**
 * 실제 BBS 서버를 임의 포트로 띄우고, 진짜 TCP(telnet)와 SSH 클라이언트로 접속해 본다.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import net from 'node:net';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ssh2 from 'ssh2';
import { PublicRepo } from '@/lib/archive/repo';
import { assertNotRoot, ROOT_REFUSAL, startBbs } from '@/backend/bbs/index';
import { VtScreen } from './vt-screen';

let bbs: Awaited<ReturnType<typeof startBbs>>;

beforeAll(async () => {
  bbs = await startBbs({ host: '127.0.0.1', sshPort: 0, telnetPort: 0, fast: true, keyDir: mkdtempSync(join(tmpdir(), 'bbs-key-')), repo: PublicRepo });
});
afterAll(async () => {
  await bbs?.close();
});

const until = (get: () => string, re: RegExp, ms = 8000) =>
  new Promise<void>((resolve, reject) => {
    const t0 = Date.now();
    const id = setInterval(() => {
      if (re.test(get())) {
        clearInterval(id);
        resolve();
      } else if (Date.now() - t0 > ms) {
        clearInterval(id);
        reject(new Error(`timeout waiting for ${re}; screen:\n${get()}`));
      }
    }, 20);
  });

describe('BBS process guard', () => {
  it('refuses user id 0 and skips the check when user ids are unavailable', async () => {
    expect(() => assertNotRoot(() => 0)).toThrow(ROOT_REFUSAL);
    expect(() => assertNotRoot(() => 1)).not.toThrow();
    expect(() => assertNotRoot(() => undefined)).not.toThrow();
    await expect(startBbs({ userId: () => 0 })).rejects.toThrow(ROOT_REFUSAL);
  });
});

describe('BBS public-only data boundary', () => {
  it('has no private archive attachment or ATLAS_PRIVATE_DIR option', () => {
    const source = readFileSync(new URL('../../backend/bbs/index.ts', import.meta.url), 'utf8');
    expect(source).not.toContain('ATLAS_PRIVATE_DIR');
    expect(source).not.toContain('private-load.server');
    expect(source).not.toContain('loadPrivateArchive');
    expect(source).not.toContain('createRepo');
    expect('privateOn' in bbs).toBe(false);
  });
});

describe('BBS over telnet', () => {
  it('negotiates, shows the menu, answers WHOIS AAPL, BYE closes', async () => {
    const sock = net.connect(bbs.telnetPort, '127.0.0.1');
    const screen = new VtScreen();
    const raw: number[] = [];
    let closed = false;
    sock.on('data', (b) => {
      raw.push(...b);
      // IAC 협상 바이트는 화면에 쓰지 않는다
      const clean: number[] = [];
      for (let i = 0; i < b.length; i++) {
        if (b[i] === 255) {
          i += 2;
          continue;
        }
        clean.push(b[i]!);
      }
      screen.feed(Buffer.from(clean).toString('utf8'));
    });
    sock.on('close', () => (closed = true));
    await until(() => screen.text(), /ATLAS> *$/m);
    expect(raw.slice(0, 3)).toEqual([255, 251, 1]); // IAC WILL ECHO
    expect(screen.text()).toContain('MAIN MENU');
    sock.write('WHOIS AAPL\r\n');
    await until(() => screen.text(), /WHOIS :: Apple Inc\. \(AAPL\)/);
    expect(screen.text()).toContain('0000320193');
    sock.write('BYE\r');
    await until(() => (closed ? 'closed' : ''), /closed/);
  });
});

describe('BBS over SSH', () => {
  it('guest login without password, shell works, exec is refused', async () => {
    const c = new ssh2.Client();
    await new Promise<void>((resolve, reject) => {
      c.on('ready', () => resolve()).on('error', reject).connect({ host: '127.0.0.1', port: bbs.sshPort, username: 'guest', password: '', readyTimeout: 8000, hostVerifier: () => true });
    });
    const execRefused = await new Promise<boolean>((resolve) => c.exec('ls /', (err, ch) => (err ? resolve(true) : (ch.on('close', () => resolve(false)), ch.end()))));
    expect(execRefused).toBe(true);
    const screen = new VtScreen();
    const ch = await new Promise<ssh2.ClientChannel>((resolve, reject) => c.shell({ cols: 80, rows: 25, term: 'xterm-256color' }, (err, s) => (err ? reject(err) : resolve(s))));
    ch.on('data', (d: Buffer) => screen.feed(d.toString('utf8')));
    await until(() => screen.text(), /ATLAS> *$/m);
    ch.write('GO US\r');
    await until(() => screen.text(), /KOREA vs 10 SELECTED/);
    expect(screen.text()).toMatch(/10 selected case studies, SEC EDGAR/);
    ch.write('6\r');
    await until(() => screen.text(), /WHOIS :: Enron Corp\./);
    const closed = new Promise<void>((r) => ch.on('close', () => r()));
    ch.write('BYE\r');
    await closed;
    c.end();
  });
});

describe('BBS STORY screen over SSH', () => {
  it('shows the same act-1 story screen as the web terminal: timeline bar, workout affiliates, 3 layers, source box', async () => {
    const c = new ssh2.Client();
    await new Promise<void>((resolve, reject) => {
      c.on('ready', () => resolve()).on('error', reject).connect({ host: '127.0.0.1', port: bbs.sshPort, username: 'guest', password: '', readyTimeout: 8000, hostVerifier: () => true });
    });
    const screen = new VtScreen();
    const ch = await new Promise<ssh2.ClientChannel>((resolve, reject) => c.shell({ cols: 80, rows: 25, term: 'xterm-256color' }, (err, s) => (err ? reject(err) : resolve(s))));
    ch.on('data', (d: Buffer) => screen.feed(d.toString('utf8')));
    await until(() => screen.text(), /ATLAS> *$/m);
    ch.write('STORY 1999\r');
    await until(() => screen.text(), /\[>1999<\]/);
    const text = screen.text();
    expect(text).toContain('12 NAMED IN THIS EVENT');
    expect(text).toContain('THE RECORD');
    expect(text).toMatch(/SOURCE sed-\d+/);
    expect(text).toContain('[W]');
    const closed = new Promise<void>((r) => ch.on('close', () => r()));
    ch.write('BYE\r');
    await closed;
    c.end();
  });
});
