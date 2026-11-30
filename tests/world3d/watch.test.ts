import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { WATCH_EVENT_IDS } from '@/lib/botanical/watch';
import { PATHS, TOTALS } from '@/lib/world3d/data';
import { LINE_DROP_EVENT, WATCH_FOCUS, answerCounts, continueIndex, worldChapters } from '@/lib/world3d/watch';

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

  it('after a redial the story continues with the chapter right after the terminal line drop', () => {
    const chapters = worldChapters('en');
    const drop = chapters.findIndex((c) => c.eventId === LINE_DROP_EVENT);
    expect(drop, 'the line-drop event is a chapter').toBeGreaterThanOrEqual(0);
    expect(chapters[drop]!.date).toBe('1999-08-26');
    const i = continueIndex(chapters);
    expect(i).toBe(drop + 1);
    expect(chapters[i]!.date > chapters[drop]!.date).toBe(true);
  });

  it('the answer counts every piece once, by its own recorded state', () => {
    const counts = answerCounts();
    expect(Object.keys(counts).sort()).toEqual(['ended', 'gap', 'last', 'still']);
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(TOTALS.paths);
    for (const state of ['still', 'last', 'ended', 'gap'] as const) {
      expect(counts[state]).toBe(PATHS.filter((p) => p.state === state).length);
    }
  });

  it('time only runs forward through the chapters', () => {
    const years = worldChapters('en').map((c) => c.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(years[0]).toBe(1998);
    expect(years.at(-1)).toBe(2026);
  });
});
