import { describe, expect, it } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SCRIPT = resolve(__dirname, '../../scripts/check-no-private.mjs');

function repo(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-check-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body);
  return dir;
}
const run = (dir: string) => spawnSync('node', [SCRIPT, dir], { encoding: 'utf8' });

// 패턴은 런타임에 조합한다. 이 테스트 파일이 검사에 걸리지 않게 하기 위해서다.
const fakeId = ['A2a', 'EVT', '0001'].join('-');
const fakeDir = ['atlas', 'lineage', 'private'].join('-');

describe('check-no-private', () => {
  it('passes a clean repository', () => {
    const r = run(repo({ 'a.json': '{"id":"FIX-EVT-0001"}' }));
    expect(r.status).toBe(0);
  });
  it('fails on a research record ID', () => {
    const r = run(repo({ 'a.json': `{"id":"${fakeId}"}` }));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('research-id');
    expect(r.stderr).not.toContain(fakeId); // 내용은 출력하지 않는다
  });
  it('fails on conflict-row and UI-convention IDs too (types CON and UIC, found 2026-11-25)', () => {
    for (const kind of ['CON', 'UIC']) {
      const r = run(repo({ 'a.md': `row ${['A1', kind, '0001'].join('-')}` }));
      expect(r.status, kind).toBe(1);
    }
    // 자리표시자(NNNN)는 실제 ID가 아니므로 통과한다
    expect(run(repo({ 'a.md': `row ${['A1', 'CON', 'NNNN'].join('-')}` })).status).toBe(0);
  });
  it('fails on the private folder name', () => {
    expect(run(repo({ 'n.md': `see ../${fakeDir}/data` })).status).toBe(1);
  });
  it('fails on a .docx file', () => {
    expect(run(repo({ 'memo.docx': 'x' })).status).toBe(1);
  });
});
