import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { WATCH_EVENT_IDS } from '@/lib/botanical/watch';
import { PATHS } from '@/lib/world3d/data';
import { WATCH_FOCUS, worldChapters } from '@/lib/world3d/watch';

describe('Watch in the 3D world', () => {
  it('uses the same eleven chapters as the time city, in the same order', () => {
    for (const lang of ['en', 'ko'] as const) expect(worldChapters(lang).map((c) => c.eventId)).toEqual([...WATCH_EVENT_IDS]);
  });

  it('every chapter has a focus written down, none falls back silently', () => {
    for (const id of WATCH_EVENT_IDS) expect(WATCH_FOCUS[id], id).toBeDefined();
  });

  it('a company focus is a path whose own record holds the event', () => {
    for (const c of worldChapters('en')) {
      if (c.focus === 'chamber') continue;
      const path = PATHS.find((p) => p.id === c.focus);
      expect(path, c.focus).toBeDefined();
      expect(path!.events.map((e) => e.eventId), `${c.focus} ${c.eventId}`).toContain(c.eventId);
    }
  });

  it('the chamber is used only for events the archive records for the group or for many companies at once', () => {
    for (const c of worldChapters('en')) {
      if (c.focus !== 'chamber') continue;
      const companies = PublicRepo.publicEvent(c.eventId)!.company_ids.length;
      expect(companies === 0 || companies > 3, `${c.eventId}: ${companies} companies`).toBe(true);
    }
  });

  it('time only runs forward through the chapters', () => {
    const years = worldChapters('en').map((c) => c.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(years[0]).toBe(1998);
    expect(years.at(-1)).toBe(2026);
  });
});
