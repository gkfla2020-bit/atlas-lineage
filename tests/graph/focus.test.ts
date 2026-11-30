import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { buildGraph } from '@/lib/graph/build';
import { focusNodeForCompany } from '@/lib/graph/focus';

describe('focusNodeForCompany', () => {
  const graph = buildGraph(PublicRepo);

  it('prefers the outcome node for Korean and U.S. companies', () => {
    expect(focusNodeForCompany(graph, 'daewoo-shipbuilding')).toBe('o:daewoo-shipbuilding');
    expect(focusNodeForCompany(graph, 'us-enron')).toBe('o:us-enron');
  });

  it('falls back to the latest company node when the outcome is absent', () => {
    const nodes = graph.nodes.filter((n) => n.id !== 'o:daewoo-shipbuilding');
    const expected = nodes
      .filter((n) => n.companyKey === 'daewoo-shipbuilding')
      .sort((a, b) => b.year - a.year || a.id.localeCompare(b.id))[0]!.id;
    expect(focusNodeForCompany({ ...graph, nodes }, 'daewoo-shipbuilding')).toBe(expected);
  });

  it('is independent of graph-node input order', () => {
    expect(focusNodeForCompany({ ...graph, nodes: [...graph.nodes].reverse() }, 'daewoo-shipbuilding')).toBe('o:daewoo-shipbuilding');
  });

  it('returns null when the company has no graph node', () => {
    expect(focusNodeForCompany(graph, 'no-such-company')).toBeNull();
  });
});
