import { describe, expect, it } from 'vitest';
import { focusNodeId } from '@/lib/graph/focus';
import { buildGraph, YEAR_END } from '@/lib/graph/build';
import { PublicRepo } from '@/lib/archive/repo';
import { runCommand } from '@/lib/terminal/engine';

// spec 04 요구 4.1: 조회한 회사 → 대시보드 노드(순수 함수). 노드 없는 회사와 미국 회사 포함.
describe('terminal to dashboard continuity (spec 04)', () => {
  const g = buildGraph(PublicRepo, { year: YEAR_END, country: 'ALL', cohort: 'all' } as never);
  it('a Daewoo company maps to its node', () => {
    expect(focusNodeId(g.nodes, 'daewoo-international')).toMatch(/daewoo-international/);
  });
  it('a US company maps to its node', () => {
    const us = PublicRepo.companiesIn('US')[0]!;
    expect(focusNodeId(g.nodes, us.key)).not.toBeNull();
  });
  it('a company without a node, or no trail, gives null (default selection stays)', () => {
    expect(focusNodeId(g.nodes, 'no-such-company')).toBeNull();
    expect(focusNodeId(g.nodes, null)).toBeNull();
  });
  it('WHOIS and LINEAGE report the looked-up company', () => {
    const r = runCommand('WHOIS 대우인터내셔널', { lang: 'ko', cols: 80, repo: PublicRepo, today: '2026-11-29' } as never);
    expect(r.effects).toContainEqual({ type: 'focus', company: 'daewoo-international' });
    const l = runCommand('LINEAGE Apple', { lang: 'en', cols: 80, repo: PublicRepo, today: '2026-11-29' } as never);
    expect(l.effects.some((e) => e.type === 'focus')).toBe(true);
  });
});
