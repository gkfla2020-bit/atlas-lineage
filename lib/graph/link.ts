/**
 * Graph ↔ evidence links (explorer redesign, 2026-12-01). A graph edge that draws an archive event
 * carries the inspector's event id (`GEdge.eventId`); these helpers turn a picked node into that event
 * and an event back into the node to light up, so the graph and the evidence panel point at the same record.
 */
import type { Graph } from './build';

/** The event a picked step, branch or outcome node stands for. Company and group nodes stand for no single event. */
export function eventForNode(g: Graph, nodeId: string): string | null {
  if (nodeId.startsWith('c:') || nodeId.startsWith('g:')) return null;
  const into = g.edges.find((e) => e.target === nodeId && e.eventId);
  if (into) return into.eventId!;
  // a business that came in (an acquisition) is drawn branch -> company
  return g.edges.find((e) => e.source === nodeId && e.eventId)?.eventId ?? null;
}

/** The node that shows an event: where its edge ends, or where an incoming business starts. */
export function nodeForEvent(g: Graph, eventId: string): string | null {
  const e = g.edges.find((x) => x.eventId === eventId);
  if (!e) return null;
  // A business that came in (an acquisition) starts on its branch node; every other event ends on its
  // node, a split on the new company's own node.
  return e.source.startsWith('b:') ? e.source : e.target;
}
