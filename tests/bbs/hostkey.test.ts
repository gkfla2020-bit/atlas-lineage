/**
 * ssh2가 만든 ed25519 키 약 0.5%는 같은 라이브러리가 읽지 못한다(측정: 3000개 중 16개).
 * 이전에는 이 때문에 BBS 서버 테스트와 서버 첫 실행이 무작위로 실패했다.
 */
import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ssh2 from 'ssh2';
import { generateReadableKey, hostKey } from '@/backend/bbs/ssh';

const { utils } = ssh2;

describe('SSH host key', () => {
  it('every generated key can be read back (2000 keys)', () => {
    for (let i = 0; i < 2000; i++) {
      expect(utils.parseKey(generateReadableKey()) instanceof Error).toBe(false);
    }
  });

  it('replaces an unreadable key file left by an earlier run', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bbs-key-'));
    writeFileSync(join(dir, 'host_ed25519'), 'not a key', { mode: 0o600 });
    const key = hostKey(dir);
    expect(utils.parseKey(key) instanceof Error).toBe(false);
    expect(readFileSync(join(dir, 'host_ed25519')).toString()).not.toBe('not a key');
  });
});
