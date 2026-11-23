import { describe, expect, it } from 'vitest';
import { buildGraph, hasCycle, pathFor } from '@/lib/graph/build';
import { inspect } from '@/lib/graph/inspector';
import { PublicRepo } from '@/lib/archive/repo';

const repo = PublicRepo;

describe('2026 knowledge graph data', () => {
  const g = buildGraph(repo);

  it('has no cycles and every edge has evidence or is marked unverified', () => {
    expect(hasCycle(g)).toBe(false);
    for (const e of g.edges) {
      expect(e.docs.length > 0 || e.verified === false, e.id).toBe(true);
      for (const d of e.docs) expect(repo.source(d), `${e.id} -> ${d}`).not.toBeNull();
    }
  });

  it('every edge connects existing nodes; node ids are unique', () => {
    const ids = new Set(g.nodes.map((n) => n.id));
    expect(ids.size).toBe(g.nodes.length);
    for (const e of g.edges) {
      expect(ids.has(e.source), e.id).toBe(true);
      expect(ids.has(e.target), e.id).toBe(true);
    }
  });

  it('Daewoo Heavy -> DSME -> Hanwha Ocean is one highlighted path', () => {
    const p = pathFor(g, 'o:daewoo-shipbuilding');
    expect(p.nodes.has('c:daewoo-heavy')).toBe(true);
    expect(p.nodes.has('c:daewoo-shipbuilding')).toBe(true);
    expect(g.nodes.find((n) => n.id === 'o:daewoo-shipbuilding')!.label.ko).toContain('한화오션');
    // 다른 회사 줄(대우자동차)은 켜지지 않는다
    expect(p.nodes.has('c:daewoo-motor')).toBe(false);
  });

  it('Lehman: the entity line and the business branch split apart', () => {
    const lehman = g.edges.filter((e) => e.companyKey === 'us-lehman');
    const biz = lehman.filter((e) => e.layer === 'business');
    const ent = lehman.filter((e) => e.layer === 'entity' && e.type !== 'baseline');
    expect(biz.map((e) => e.type)).toEqual(['asset_sale']);
    expect(g.nodes.find((n) => n.id === biz[0]!.target)!.label.en).toBe('Barclays Capital Inc.');
    expect(ent.map((e) => e.type)).toEqual(['chapter11', 'plan_effective']);
    expect(g.nodes.find((n) => n.id === 'o:us-lehman')!.kind).toBe('outcome');
  });

  it('every Daewoo division is reachable from the group node', () => {
    const p = pathFor(g, 'g:daewoo');
    for (const c of repo.companiesIn('KR').filter((x) => x.affiliate)) expect(p.nodes.has(`c:${c.key}`), c.key).toBe(true);
  });

  it('year filter: 1999 shows fewer nodes and edges than 2026', () => {
    const g99 = buildGraph(repo, { year: 1999 });
    expect(g99.nodes.length).toBeLessThan(g.nodes.length);
    expect(g99.edges.every((e) => e.year <= 1999)).toBe(true);
    expect(g99.nodes.some((n) => n.id === 'o:daewoo-shipbuilding')).toBe(false);
  });

  it('country and cohort filters', () => {
    expect(buildGraph(repo, { country: 'KR' }).nodes.every((n) => n.country === 'KR')).toBe(true);
    const failed = buildGraph(repo, { country: 'US', cohort: 'failed' });
    expect(new Set(failed.lanes.map((l) => l.companyKey))).toEqual(new Set(['us-enron', 'us-worldcom', 'us-lehman', 'us-blockbuster', 'us-kodak']));
  });

  it('layout is deterministic and builds in under 50 ms', () => {
    const a = JSON.stringify(buildGraph(repo));
    const t0 = performance.now();
    const b = JSON.stringify(buildGraph(repo));
    expect(performance.now() - t0).toBeLessThan(50);
    expect(b).toBe(a);
  });
});

describe('inspector', () => {
  it('DSME: same summary as the terminal, sources with quotes, ATLAS link', () => {
    const i = inspect(repo, 'daewoo-shipbuilding')!;
    expect(i.summary.ownerChanges).toBe(2);
    expect(i.fate.ko).toBe('매각');
    expect(i.events.some((e) => e.layer === 'entity')).toBe(true);
    expect(i.sources.length).toBeGreaterThan(0);
    expect(i.links.some((l) => l.label === 'Sedaily ATLAS')).toBe(true);
  });
  it('Enron: SEC events in date order with [entity]/[business] and the gap note', () => {
    const i = inspect(repo, 'us-enron')!;
    expect(i.events.map((e) => e.date)).toEqual([...i.events.map((e) => e.date)].sort());
    expect(i.events.find((e) => e.type.en === 'asset sale')!.layer).toBe('business');
    expect(i.gaps.length).toBe(1);
    expect(i.sources.every((s) => s.quote && s.quote_hash)).toBe(true);
  });
  it('unknown key returns null', () => {
    expect(inspect(repo, 'no-such-company')).toBeNull();
  });
});

describe('semantic zoom', async () => {
  const { semanticZoom } = await import('@/components/dash/LineageFlow');
  it('far below 0.72 zoom; label scale keeps about 12 px on screen, capped at 3x', () => {
    expect(semanticZoom(1)).toEqual({ far: false, kz: 1.0434782608695652 });
    const z = semanticZoom(0.4);
    expect(z.far).toBe(true);
    expect(11.5 * z.kz * 0.4).toBeCloseTo(12);
    expect(semanticZoom(0.1).kz).toBe(3);
  });
});
