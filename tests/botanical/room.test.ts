import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { buildBotanicalModel } from '@/lib/botanical/model';
import { floorsOf, roomFor } from '@/lib/botanical/room';

describe('Floor room (VER 3)', () => {
  const model = buildBotanicalModel('ko', PublicRepo);
  const keys = model.paths.map((p) => p.key);
  const dsme = model.paths.find((p) => p.key === 'daewoo-shipbuilding')!;

  it('numbers the floors by the company events, oldest first', () => {
    const floors = floorsOf(dsme.key, dsme.eventIds, PublicRepo);
    expect(floors.map((e) => e.date)).toEqual([...floors.map((e) => e.date)].sort());
    expect(floors[0]!.id).toBe('evt-1978-okpo');
    expect(floors).toHaveLength(dsme.eventIds.length);
  });

  it('puts only the event sources in the room and groups excerpts by document', () => {
    const room = roomFor(dsme.key, 'evt-2000-06-27-heavy-split', dsme.eventIds, keys, PublicRepo)!;
    expect(room.floor).toBe(3);
    const ids = room.documents.map((d) => d.doc.doc_id);
    expect(ids).toEqual([...new Set(room.event.sources.map((s) => s.doc_id))]);
    const main = room.documents.find((d) => d.doc.doc_id === 'sed-10144107')!;
    for (const quote of main.quotes) expect(room.event.sources.some((s) => s.quote === quote)).toBe(true);
    expect(main.quotes.length).toBeGreaterThanOrEqual(1);
  });

  it('opens doors only to the other companies the same record names', () => {
    const room = roomFor(dsme.key, 'evt-2000-06-27-heavy-split', dsme.eventIds, keys, PublicRepo)!;
    expect(room.doors.sort()).toEqual(['daewoo-heavy', 'daewoo-machinery']);
    const alone = roomFor(dsme.key, 'evt-1978-okpo', dsme.eventIds, keys, PublicRepo)!;
    expect(alone.doors).toEqual([]);
  });

  it('never quotes a wire story', () => {
    for (const path of model.paths) {
      for (const event of floorsOf(path.key, path.eventIds, PublicRepo)) {
        const room = roomFor(path.key, event.id, path.eventIds, keys, PublicRepo)!;
        for (const d of room.documents) if (/연합뉴스/.test(d.doc.publisher)) expect(d.quotes).toEqual([]);
      }
    }
  });

  it('returns no room for an event that is not on this building', () => {
    expect(roomFor(dsme.key, 'evt-2010-11-01-posco-affiliate', dsme.eventIds, keys, PublicRepo)).toBeNull();
  });
});
