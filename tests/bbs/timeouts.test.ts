import { afterEach, describe, expect, it } from 'vitest';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ssh2 from 'ssh2';
import { BbsConnection, type TimerScheduler } from '@/backend/bbs/connection';
import { startBbs } from '@/backend/bbs/index';
import { DEFAULT_LIMITS } from '@/backend/bbs/limits';
import { fixtureRepo } from '../terminal/helpers';

class FakeTimers implements TimerScheduler {
  now = 0;
  private nextId = 1;
  private jobs = new Map<number, { at: number; handler: () => void }>();

  setTimeout(handler: () => void, ms: number): number {
    const id = this.nextId++;
    this.jobs.set(id, { at: this.now + ms, handler });
    return id;
  }

  clearTimeout(handle: unknown): void {
    this.jobs.delete(handle as number);
  }

  advance(ms: number): void {
    this.now += ms;
    while (true) {
      const due = [...this.jobs.entries()].filter(([, job]) => job.at <= this.now).sort((a, b) => a[1].at - b[1].at || a[0] - b[0]);
      if (due.length === 0) return;
      const [id, job] = due[0]!;
      this.jobs.delete(id);
      job.handler();
    }
  }
}

const keyDirs: string[] = [];
afterEach(() => {
  for (const dir of keyDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const waitFor = async (check: () => boolean, timeoutMs = 2_000) => {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error('timed out waiting for BBS timeout state');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

describe('BBS security timers', () => {
  it('closes an authenticated SSH client that does not request a shell before the deadline', async () => {
    const timers = new FakeTimers();
    const keyDir = mkdtempSync(join(tmpdir(), 'bbs-pre-shell-key-'));
    keyDirs.push(keyDir);
    const bbs = await startBbs({
      host: '127.0.0.1',
      sshPort: 0,
      telnetPort: 0,
      fast: true,
      keyDir,
      repo: fixtureRepo,
      limits: { ...DEFAULT_LIMITS, beforeShellMs: 100 },
      admissionNow: () => timers.now,
      timers,
    });
    const client = new ssh2.Client();
    client.on('error', () => {});
    try {
      await new Promise<void>((resolve, reject) => {
        client.on('ready', resolve).on('error', reject).connect({ host: '127.0.0.1', port: bbs.sshPort, username: 'guest', password: '', readyTimeout: 2_000, hostVerifier: () => true });
      });
      expect(bbs.sessions()).toBe(1);
      const closed = once(client, 'close');
      timers.advance(99);
      expect(bbs.sessions()).toBe(1);
      timers.advance(1);
      await closed;
      await waitFor(() => bbs.sessions() === 0);
    } finally {
      client.destroy();
      await bbs.close();
    }
  });

  it('ends a BBS session at the total deadline even if the client remains connected', () => {
    const timers = new FakeTimers();
    let ended = 0;
    const connection = new BbsConnection(() => {}, () => (ended += 1), {
      repo: fixtureRepo,
      fast: true,
      transport: 'test',
      now: () => timers.now,
      sessionMs: 100,
      idleMs: 1_000,
      timers,
    });
    connection.start();
    timers.advance(99);
    expect(ended).toBe(0);
    connection.input('HELP');
    timers.advance(1);
    expect(ended).toBe(1);
    connection.close();
    expect(ended).toBe(1);
  });
});
