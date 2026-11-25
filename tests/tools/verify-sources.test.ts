import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { cacheNames, excerptsBySource, verifyGroup, type CachedPage } from '@/scripts/verify-sources';

const group = JSON.parse(readFileSync(resolve(__dirname, '../../data/groups/daewoo.json'), 'utf8'));
const byId = excerptsBySource(group);
const sources = group.sources as { id: string; title: string; publishedAt: string; wire?: string | null }[];
const withExcerpt = sources.filter((s) => !s.wire && (byId.get(s.id) ?? []).length > 0);

describe('verify:sources (offline)', () => {
  it('finds the excerpts of every citation, by source', () => {
    expect(withExcerpt.length).toBeGreaterThan(10);
    // 통신사 기사에는 발췌가 없다(2026-11-23 08:55 결정)
    for (const s of sources.filter((x) => x.wire)) expect(byId.get(s.id) ?? []).toEqual([]);
  });

  it('matched, mismatched, no copy and held back are told apart; no excerpt text in the result', () => {
    const [a, b] = withExcerpt;
    const pages: Record<string, CachedPage> = {
      [a!.id]: { title: a!.title, publishedAtKst: a!.publishedAt, body: `앞 글 ${byId.get(a!.id)!.join('   \n ')} 뒷 글` },
      [b!.id]: { title: 'other title', publishedAtKst: '1900-01-01', body: '발췌가 없는 본문' },
    };
    const r = verifyGroup(group, (id) => pages[id] ?? null);
    const ra = r.records.find((x) => x.id === a!.id)!;
    const rb = r.records.find((x) => x.id === b!.id)!;
    expect(ra).toMatchObject({ excerptCheck: '일치', titleCheck: '일치', dateCheck: '일치' });
    expect(ra.matched).toBe(ra.excerpts);
    expect(rb).toMatchObject({ excerptCheck: '불일치', matched: 0, titleCheck: '불일치', dateCheck: '불일치' });
    expect(r.records).toHaveLength(2);
    expect(r.noCopy).toHaveLength(withExcerpt.length - 2);
    expect(r.heldBack).toEqual(sources.filter((s) => s.wire).map((s) => s.id).sort());
    const json = JSON.stringify(r);
    for (const x of byId.get(a!.id)!) expect(json).not.toContain(x);
  });

  it('cache file names follow the research fetch tool', () => {
    expect(cacheNames('sed-10099961')).toEqual(['sed-10099961.json', '10099961.json']);
    expect(cacheNames('naver-011-0002294063')).toEqual(['naver-011-0002294063.json']);
  });

  it('CLI: with no copies it reports, exits 0 and writes nothing; --strict exits 1', () => {
    const cache = mkdtempSync(join(tmpdir(), 'atlas-cache-'));
    const out = join(mkdtempSync(join(tmpdir(), 'atlas-out-')), 'sources.json');
    const tsx = resolve(__dirname, '../../node_modules/.bin/tsx');
    const run = (...extra: string[]) =>
      spawnSync(tsx, ['scripts/verify-sources.ts', '--cache', cache, '--out', out, ...extra], { cwd: resolve(__dirname, '../..'), encoding: 'utf8' });
    const r = run('--write');
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('compared 0');
    expect(r.stdout).toContain('nothing compared; no file written');
    expect(existsSync(out)).toBe(false);
    expect(run('--strict').status).toBe(1);
    // 사본 하나를 두면 그 출처만 기록된다
    const s = withExcerpt[0]!;
    writeFileSync(join(cache, cacheNames(s.id).at(-1)!), JSON.stringify({ title: s.title, publishedAtKst: s.publishedAt, body: byId.get(s.id)!.join(' ') }));
    expect(run('--write').status).toBe(0);
    const file = JSON.parse(readFileSync(out, 'utf8'));
    expect(file.records).toEqual([expect.objectContaining({ id: s.id, excerptCheck: '일치' })]);
  });
});
