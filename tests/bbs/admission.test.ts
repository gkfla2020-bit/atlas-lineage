import { afterEach, describe, expect, it } from 'vitest';
import { once } from 'node:events';
import net from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ssh2 from 'ssh2';
import { PublicRepo } from '@/lib/archive/repo';
import { startBbs } from '@/backend/bbs/index';
import { DEFAULT_LIMITS, REFUSAL_LINE } from '@/backend/bbs/limits';

const keyDirs: string[] = [];
afterEach(() => {
  for (const dir of keyDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const waitFor = async (check: () => boolean, timeoutMs = 2_000) => {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timed out waiting for BBS admission state');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

const refusedSsh = (port: number) => new Promise<boolean>((resolve) => {
  const client = new ssh2.Client();
  let ready = false;
  const timer = setTimeout(() => {
    client.destroy();
    resolve(!ready);
  }, 2_000);
  const done = () => {
    clearTimeout(timer);
    resolve(!ready);
  };
  client.on('ready', () => {
    ready = true;
    client.end();
    done();
  });
  client.on('error', done);
  client.on('close', done);
  client.connect({ host: '127.0.0.1', port, username: 'guest', password: '', readyTimeout: 1_000, hostVerifier: () => true });
});

describe('BBS admission at TCP accept', () => {
  it('shares the global limit across telnet and pre-authentication SSH and uses the fixed telnet refusal', async () => {
    const keyDir = mkdtempSync(join(tmpdir(), 'bbs-admission-key-'));
    keyDirs.push(keyDir);
    const bbs = await startBbs({
      host: '127.0.0.1',
      sshPort: 0,
      telnetPort: 0,
      fast: true,
      keyDir,
      repo: PublicRepo,
      limits: { ...DEFAULT_LIMITS, maxConnections: 1 },
    });
    const first = net.connect(bbs.telnetPort, '127.0.0.1');
    try {
      await once(first, 'connect');
      await waitFor(() => bbs.sessions() === 1);

      const second = net.connect(bbs.telnetPort, '127.0.0.1');
      let refusal = '';
      second.setEncoding('utf8');
      second.on('data', (chunk) => (refusal += chunk));
      await once(second, 'close');
      expect(refusal).toBe(REFUSAL_LINE);
      expect(await refusedSsh(bbs.sshPort)).toBe(true);
      expect(bbs.sessions()).toBe(1);

      first.destroy();
      await once(first, 'close');
      await waitFor(() => bbs.sessions() === 0);

      const allowed = new ssh2.Client();
      await new Promise<void>((resolve, reject) => {
        allowed.on('ready', resolve).on('error', reject).connect({ host: '127.0.0.1', port: bbs.sshPort, username: 'guest', password: '', readyTimeout: 2_000, hostVerifier: () => true });
      });
      expect(bbs.sessions()).toBe(1);
      const closed = once(allowed, 'close');
      allowed.end();
      await closed;
      await waitFor(() => bbs.sessions() === 0);
    } finally {
      first.destroy();
      await bbs.close();
    }
  });
});
