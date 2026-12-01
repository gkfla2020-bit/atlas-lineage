import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { buildGraph } from '@/lib/graph/build';
import { inspect } from '@/lib/graph/inspector';
import { eventForNode, nodeForEvent } from '@/lib/graph/link';

const graph = buildGraph(PublicRepo);
const companies = [...new Set(graph.edges.map((e) => e.companyKey))];

describe('graph ↔ evidence links', () => {
  it('every event edge names an event the evidence panel lists for that company', () => {
    for (const e of graph.edges.filter((x) => x.eventId)) {
      const ids = inspect(PublicRepo, e.companyKey)!.events.map((x) => x.id);
      expect(ids, `${e.id}`).toContain(e.eventId);
    }
  });

  it('an event found from its node leads back to the same event (Korea and U.S.)', () => {
    let checked = 0;
    for (const key of companies) {
      for (const ev of inspect(PublicRepo, key)!.events) {
        const node = nodeForEvent(graph, ev.id);
        // not drawn, or a split that ends on the new company's own node (picking that node picks the company)
        if (!node || node.startsWith('c:')) continue;
        expect(eventForNode(graph, node), `${key} ${ev.id} -> ${node}`).toBe(ev.id);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(50);
  });

  it('company and group nodes stand for no single event', () => {
    expect(eventForNode(graph, 'c:daewoo-shipbuilding')).toBeNull();
    expect(eventForNode(graph, 'g:daewoo')).toBeNull();
    expect(nodeForEvent(graph, 'no-such-event')).toBeNull();
  });
});
