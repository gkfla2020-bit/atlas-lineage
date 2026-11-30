import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { BOTANICAL_ORDER, buildBotanicalModel } from '@/lib/botanical/model';

describe('Botanical Lineage model', () => {
  const model = buildBotanicalModel('en', PublicRepo);

  it('keeps the canonical 18 paths in editorial tree order', () => {
    expect(model.paths.map((path) => path.key)).toEqual([...BOTANICAL_ORDER]);
    expect(new Set(model.paths.map((path) => path.key))).toHaveLength(18);
  });

  it('uses the same 12 / 2 / 2 / 2 states as Signal and the canonical archive', () => {
    expect(model.counts).toEqual({ live: 12, last: 2, ended: 2, gap: 2 });
  });

  it('includes all 87 public events and all 83 source records', () => {
    expect(model.events).toHaveLength(87);
    expect(model.sourceCount).toBe(83);
  });

  it('grounds every event in a source present in the source registry', () => {
    const sourceIds = new Set(PublicRepo.group.sources.map((source) => source.id));
    for (const event of model.events) {
      expect(event.sourceIds.length, event.id).toBeGreaterThan(0);
      for (const id of event.sourceIds) expect(sourceIds.has(id), `${event.id}: ${id}`).toBe(true);
    }
  });

  it('stops ended and gap paths at the last cited transition instead of extending them to 2026', () => {
    const byKey = Object.fromEntries(model.paths.map((path) => [path.key, path]));
    expect(byKey['daewoo-corp']).toMatchObject({ state: 'ended', recordThrough: 2005, to: '' });
    expect(byKey['daewoo-heavy']).toMatchObject({ state: 'ended', recordThrough: 2005, to: '' });
    expect(byKey['daewoo-telecom']).toMatchObject({ state: 'gap', recordThrough: 2012, to: '' });
    expect(byKey['daewoo-motor-sales']).toMatchObject({ state: 'gap', recordThrough: 2011, to: '' });
  });

  it('keeps the selected shipbuilding path fully grounded', () => {
    const shipbuilding = model.paths.find((path) => path.key === 'daewoo-shipbuilding');
    expect(shipbuilding).toMatchObject({ state: 'live', to: 'Hanwha Ocean', asOf: '2026-10-05' });
    expect(shipbuilding!.eventIds).toHaveLength(8);
    expect(shipbuilding!.sourceIds).toHaveLength(10);
  });

  it('localizes path names without changing keys or states', () => {
    const ko = buildBotanicalModel('ko', PublicRepo);
    const shipbuilding = ko.paths.find((path) => path.key === 'daewoo-shipbuilding');
    expect(shipbuilding).toMatchObject({ from: '대우조선해양', to: '한화오션', state: 'live' });
    expect(ko.paths.map((path) => path.key)).toEqual(model.paths.map((path) => path.key));
  });
});
