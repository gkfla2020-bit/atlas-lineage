import { describe, expect, it } from 'vitest';
import { usCorpus } from '@/lib/archive/global';
import { US } from '@/lib/world3d/data';
import { builtAt, usBuildingPlan, usIslandLayout, US_FLOOR } from '@/lib/world3d/us-buildings';

// 2026-12-01 (docs/design/us-island/v1): one floor per filed event, two blocks across a street.
const ORDER = [...US].sort((a, b) => a.date.localeCompare(b.date) || a.en.localeCompare(b.en));
const layout = usIslandLayout(ORDER);

describe('U.S. island buildings', () => {
  it('builds one floor per filed event, in date order, and a crown only for a latest filing', () => {
    for (const c of usCorpus.companies) {
      const b = usBuildingPlan(c);
      const events = [...c.events].sort((x, y) => x.date.localeCompare(y.date));
      expect(b.floors.map((f) => [f.type, f.date])).toEqual(events.filter((e) => e.type !== 'current_state').map((e) => [e.type, e.date]));
      expect(!!b.crown).toBe(events.some((e) => e.type === 'current_state'));
      expect(b.floors[0]!.kind).toBe('podium');
    }
  });

  it('turns the lights off from a Chapter 11 filing until an emergence, and draws only an outline after a liquidation', () => {
    for (const c of usCorpus.companies) {
      let lit = true, ghost = false;
      for (const f of usBuildingPlan(c).floors) {
        if (f.type === 'chapter11') lit = false;
        if (f.type === 'emergence') lit = true;
        if (f.type === 'plan_effective' || f.type === 'liquidation') ghost = true;
        expect(f.ghost).toBe(ghost);
        expect(f.lit).toBe(lit && !ghost);
      }
    }
    const kodak = usBuildingPlan(usCorpus.companies.find((c) => c.id === 'us-kodak')!);
    expect(kodak.floors.map((f) => f.lit)).toEqual([true, false, true, true]); // filed 2012, emerged 2013
    const worldcom = usBuildingPlan(usCorpus.companies.find((c) => c.id === 'us-worldcom')!);
    expect(worldcom.floors.filter((f) => f.bridge).map((f) => f.date)).toEqual(['2006-01-06']); // into Verizon, not the 1998 MCI deal
  });

  it('splits the island by whether the company still files, and keeps every building apart and on the island', () => {
    const still = layout.buildings.filter((b) => b.block === 'still').map((b) => b.id).sort();
    expect(still).toEqual(usCorpus.companies.filter((c) => c.events.some((e) => e.type === 'current_state')).map((c) => c.id).sort());
    const boxes = layout.buildings.map((b) => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      const add = (x: number, z: number, w: number, d: number) => { x0 = Math.min(x0, b.x + x - w / 2); x1 = Math.max(x1, b.x + x + w / 2); z0 = Math.min(z0, b.z + z - d / 2); z1 = Math.max(z1, b.z + z + d / 2); };
      for (const f of b.floors) {
        add(f.x, f.z, f.w, f.d);
        if (f.annex) add(f.annex.x, f.annex.z, f.annex.w, f.annex.d);
        if (f.bridge) add(f.x - f.w / 2 - f.bridge.length / 2, f.z, f.bridge.length, 0.3);
      }
      return { id: b.id, x0, x1, z0, z1 };
    });
    for (const a of boxes) {
      expect(a.x0).toBeGreaterThanOrEqual(layout.isle.x0);
      expect(a.x1).toBeLessThanOrEqual(layout.isle.x1);
      expect(a.z0).toBeGreaterThanOrEqual(layout.isle.z0);
      expect(a.z1).toBeLessThanOrEqual(layout.isle.z1);
      for (const b of boxes) if (a !== b) expect(a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 <= b.z0 || b.z1 <= a.z0, `${a.id} overlaps ${b.id}`).toBe(true);
    }
    // the street lies between the blocks: ended (far, -z) · street · still (near, +z)
    const blockOf = (id: string) => layout.buildings.find((b) => b.id === id)!.block;
    expect(layout.street.z0).toBeGreaterThan(Math.max(...boxes.filter((x) => blockOf(x.id) === 'ended').map((x) => x.z1)));
    expect(layout.street.z1).toBeLessThan(Math.min(...boxes.filter((x) => blockOf(x.id) === 'still').map((x) => x.z0)));
  });

  it('keeps date order from far to near, column by column', () => {
    for (const block of ['ended', 'still'] as const) {
      const list = layout.buildings.filter((b) => b.block === block);
      for (let i = 2; i < list.length; i++) expect(list[i]!.z).toBeGreaterThan(list[i - 2]!.z);
    }
  });

  it('builds a floor while the year readout shows its year, and the 1998 row from the start', () => {
    // progress p shows year Y while Y < p <= Y + 1 (engine: displayYear / progressForYear)
    expect(builtAt(1998, 1999)).toBe(1);
    expect(builtAt(2001, 2001)).toBe(0);
    expect(builtAt(2001, 2002)).toBe(1);
    expect(builtAt(2026, 2026 + 11 / 12)).toBe(1);
    const enron = usBuildingPlan(usCorpus.companies.find((c) => c.id === 'us-enron')!);
    expect(enron.height).toBeCloseTo(US_FLOOR.podiumH + 3 * US_FLOOR.floorH);
  });
});
