import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validatePrivate, validatePublic } from '@/scripts/validate-data';
import { migrate } from '@/scripts/migrate-sources';
import { FIXTURE } from '../fixtures/private-archive.fixture';

const group = JSON.parse(readFileSync(resolve(__dirname, '../../data/groups/daewoo.json'), 'utf8'));
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const rules = (r: { issues: { rule: string }[] }) => r.issues.map((i) => i.rule);

describe('data validation', () => {
  it('committed public data passes and every event has sources + verified', () => {
    const r = validatePublic(group);
    expect(r.issues).toEqual([]);
    expect(r.stats.events).toBe(62);
    expect(group.events.every((e: { sources: unknown[]; verified: unknown }) => e.sources.length > 0 && typeof e.verified === 'boolean')).toBe(true);
  });

  it('migration is idempotent on the committed file', () => {
    expect(migrate(clone(group))).toEqual(group);
  });

  it('fixture private archive passes', () => {
    expect(validatePrivate(clone(FIXTURE) as never).issues).toEqual([]);
  });

  it('broken data fails: no sources, hash mismatch, 201-char quote, broken ref, long text', () => {
    const g = clone(group);
    g.events[0].sources = [];
    g.events[1].sources[0].quote_hash = '0'.repeat(64);
    const q = '가'.repeat(201);
    g.events[2].sources[0].quote = q;
    g.events[3].sources[0].doc_id = 'sed-00000000';
    g.events[4].summary.ko = '나'.repeat(601);
    delete g.events[5].verified;
    const r = rules(validatePublic(g));
    expect(r).toEqual(expect.arrayContaining(['no-sources', 'quote-hash-mismatch', 'quote-over-200', 'broken-doc-ref', 'string-too-long', 'missing-verified']));
  });
  it('a wire story carries no excerpt and needs our own sentence (2026-11-23 08:55 rule)', () => {
    const wire = new Set(group.sources.filter((s: { wire?: string }) => s.wire).map((s: { id: string }) => s.id));
    expect(wire.size).toBeGreaterThan(0);
    const g = clone(group);
    const i = g.events.findIndex((e: { sourceArticle: { source: string } }) => wire.has(e.sourceArticle.source));
    expect(i).toBeGreaterThanOrEqual(0);
    g.events[i].sourceArticle.excerpt = '통신사 기사 원문';
    const j = g.events.findIndex((e: { sourceArticle: { source: string } }, k: number) => k !== i && wire.has(e.sourceArticle.source));
    delete g.events[j].sourceArticle.wireSummary;
    expect(rules(validatePublic(g))).toEqual(expect.arrayContaining(['wire-excerpt', 'wire-without-our-sentence']));
  });
});
