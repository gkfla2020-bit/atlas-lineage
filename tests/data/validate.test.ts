import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validateGlobal, validatePrivate, validatePublic } from '@/scripts/validate-data';
import { axisOf, duplicateTypes, EVENT_AXES_STATUS } from '@/lib/lineage/event-axes';
import { migrate } from '@/scripts/migrate-sources';
import { FIXTURE } from '../fixtures/private-archive.fixture';

const group = JSON.parse(readFileSync(resolve(__dirname, '../../data/groups/daewoo.json'), 'utf8'));
const corpus = JSON.parse(readFileSync(resolve(__dirname, '../../data/global/us-corpus.json'), 'utf8'));
const axes = JSON.parse(readFileSync(resolve(__dirname, '../../data/schema/event-types.json'), 'utf8'));
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const rules = (r: { issues: { rule: string }[] }) => r.issues.map((i) => i.rule);

describe('data validation', () => {
  it('committed public data passes and every event has sources + verified', () => {
    const r = validatePublic(group);
    expect(r.issues).toEqual([]);
    expect(r.stats.events).toBe(87);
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
  it('the DSME workout exit is year-only until a primary print source is secured (review item b)', () => {
    // 2026-11-27 병합: 팀 검수 판은 서울경제 13491045(「2001년 워크아웃 졸업」)를 근거로 같은 사건을 evt-2001-dsme-exit로 둔다.
    const e = group.events.find((x: { id: string }) => x.id === 'evt-2001-dsme-exit');
    expect(e.date).toBe('2001');
    expect(e.dateNote).toContain('연 단위');
    expect(JSON.stringify(e.summary)).not.toMatch(/23 August|8월 23일/);
    const t = group.affiliates.flatMap((a: { transitions: { eventId: string; date: string }[] }) => a.transitions).find((x: { eventId: string }) => x.eventId === e.id);
    expect(t.date).toBe('2001');
    expect(group.gaps.some((g: { id: string; eventId: string }) => g.id === 'gap-cont-dsme-exit-2001' && g.eventId === e.id)).toBe(true);
  });
  it('an English excerpt over 30 words fails (journalism-grounding rule 1)', () => {
    const en = new Set(group.sources.filter((s: { lang: string }) => s.lang === 'en').map((s: { id: string }) => s.id));
    const g = clone(group);
    const e = g.events.find((x: { sourceArticle: { source: string; excerpt?: string } }) => en.has(x.sourceArticle.source) && x.sourceArticle.excerpt);
    expect(e).toBeTruthy();
    e.sourceArticle.excerpt = 'word '.repeat(31).trim();
    expect(rules(validatePublic(g))).toContain('quote-over-30-words');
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
  it('every event type sits in exactly one of the nine draft axes (team review of 2026-11-24, reply of 2026-11-25)', () => {
    expect(EVENT_AXES_STATUS).toBe('draft');
    expect(duplicateTypes()).toEqual([]);
    expect(axes.axes.map((a: { id: string }) => a.id)).toEqual(['ownership', 'restructuring', 'split', 'liquidation', 'rename', 'merger', 'alliance', 'state', 'legal']);
    expect(axes.groups).toHaveLength(6);
    // 문영광 11/25 회신: rename·merger·alliance를 나누고, 내부 상태(state)와 외부 강제 결정(legal)을 나눈다.
    expect([axisOf('daewoo', 'rename'), axisOf('daewoo', 'merger'), axisOf('daewoo', 'alliance')]).toEqual(['rename', 'merger', 'alliance']);
    expect(['milestone', 'scandal', 'death'].map((t) => axisOf('daewoo', t))).toEqual(['state', 'state', 'state']);
    expect(['court-ruling', 'approval', 'legislation'].map((t) => axisOf('daewoo', t))).toEqual(['legal', 'legal', 'legal']);
    const dw = [...new Set(group.events.map((e: { type: string }) => e.type))] as string[];
    const us = [...new Set(corpus.companies.flatMap((c: { events: { type: string }[] }) => c.events.map((e) => e.type)))] as string[];
    expect(dw.filter((t) => !axisOf('daewoo', t))).toEqual([]);
    expect(us.filter((t) => !axisOf('us', t))).toEqual([]);
    const g = clone(group);
    g.events[0].type = 'not-in-the-table';
    expect(rules(validatePublic(g))).toContain('event-type-unmapped');
    const c = clone(corpus);
    c.companies[0].events[0].type = 'not_in_the_table';
    expect(rules(validateGlobal(c))).toContain('event-type-unmapped');
  });
  it('a cross-check note is our own sentence, never a quote of the record', () => {
    const notes = group.events.flatMap((e: { crossChecks?: { note: string }[] }) => (e.crossChecks ?? []).map((c) => c.note));
    expect(notes.length).toBeGreaterThan(0);
    const g = clone(group);
    const e = g.events.find((x: { crossChecks?: unknown[] }) => x.crossChecks?.length);
    e.crossChecks[0].note = "'대우조선(2001. 8. 23 워크아웃 졸업) 포함'.";
    expect(rules(validatePublic(g))).toContain('crosscheck-quote');
  });
});
