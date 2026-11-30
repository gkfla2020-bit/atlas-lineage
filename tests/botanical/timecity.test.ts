import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { buildBotanicalModel } from '@/lib/botanical/model';
import { FIRST_YEAR, LAST_YEAR, cityTransitions, eventsPerYear, layoutTimeCity, pathAt } from '@/lib/botanical/timecity';

describe('Time machine city (version 3)', () => {
  const model = buildBotanicalModel('ko', PublicRepo);
  const transitions = cityTransitions(model, PublicRepo, 'ko');
  const layout = layoutTimeCity(model, PublicRepo, 'ko');
  const path = (key: string) => model.paths.find((item) => item.key === key)!;

  it('reads every recorded transition of the 18 paths, in date order', () => {
    const recorded = PublicRepo.group.affiliates.reduce((sum, affiliate) => sum + affiliate.transitions.length, 0);
    expect(transitions).toHaveLength(recorded);
    expect(transitions.map((t) => t.date)).toEqual([...transitions.map((t) => t.date)].sort());
  });

  it('changes a building only with a recorded transition', () => {
    const dsme = path('daewoo-shipbuilding');
    expect(pathAt(dsme, transitions, 2022)).toMatchObject({ phase: 'standing', owner: null });
    expect(pathAt(dsme, transitions, 2023)).toMatchObject({ phase: 'owned', owner: '한화그룹', changed: true });
    expect(pathAt(path('daewoo-machinery'), transitions, 2005).owner).toBe('두산그룹(두산중공업)');
    // Joining Daewoo in 1998 is not a new owner.
    expect(pathAt(path('ssangyong-motor'), transitions, 1999).owner).toBeNull();
  });

  it('takes ended, last known and gap from the archive state, not from transition types', () => {
    expect(pathAt(path('daewoo-corp'), transitions, 2004).phase).not.toBe('ended');
    expect(pathAt(path('daewoo-corp'), transitions, 2005).phase).toBe('ended');
    expect(pathAt(path('daewoo-electronics'), transitions, 2026).phase).toBe('last');
    const telecom = path('daewoo-telecom');
    expect(pathAt(telecom, transitions, telecom.recordThrough).phase).not.toBe('gap');
    expect(pathAt(telecom, transitions, telecom.recordThrough + 1).phase).toBe('gap');
  });

  it('gives every path its own 2026 lot, groups first and records that ended last', () => {
    expect(new Set([...layout.districtLot.values()].map((lot) => `${lot.col}:${lot.row}`)).size).toBe(18);
    const states = layout.districts.map((district) => path(district.key).state);
    expect(states.slice(0, model.counts.live).every((state) => state === 'live')).toBe(true);
    expect(states.slice(-model.counts.gap).every((state) => state === 'gap')).toBe(true);
    expect(layout.districts.find((district) => district.key === 'daewoo-shipbuilding')!.group).toBe('한화그룹');
    for (const district of layout.districts) {
      if (path(district.key).state === 'ended' || path(district.key).state === 'gap') expect(district.group).toBeNull();
    }
  });

  it('counts public events per dial year', () => {
    const perYear = eventsPerYear(model);
    expect([...perYear.keys()]).toEqual(Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i));
    const inRange = model.events.filter((event) => event.year >= FIRST_YEAR && event.year <= LAST_YEAR).length;
    expect([...perYear.values()].reduce((a, b) => a + b, 0)).toBe(inRange);
  });
});
