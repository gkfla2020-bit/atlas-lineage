import type { GNode, Graph } from './build';

const kindRank = (n: GNode) => (n.kind === 'outcome' ? 2 : n.kind === 'company' ? 1 : 0);

/**
 * Pick one stable graph node for a company handoff.
 * Outcome wins; otherwise the latest node wins. The id tie-break makes the result independent
 * of graph-node input order.
 */
export function focusNodeForCompany(graph: Graph, companyKey: string): string | null {
  const candidates = graph.nodes.filter((n) => n.companyKey === companyKey);
  if (!candidates.length) return null;
  return [...candidates].sort((a, b) => kindRank(b) - kindRank(a) || b.year - a.year || a.id.localeCompare(b.id))[0]!.id;
}
