import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { buildBotanicalModel } from '@/lib/botanical/model';
import { FIRST_YEAR, LAST_YEAR, cityTransitions, motionVerb, pathAt } from '@/lib/botanical/timecity';
import { WATCH_EVENT_IDS, watchCards } from '@/lib/botanical/watch';

describe('Watch chapters', () => {
  for (const lang of ['en', 'ko'] as const) {
    const cards = watchCards(lang, PublicRepo);
    it(`${lang}: eleven public events, in time order, inside the city's years`, () => {
      expect(cards).toHaveLength(WATCH_EVENT_IDS.length);
      expect(cards.map((c) => c.date)).toEqual([...cards.map((c) => c.date)].sort());
      for (const c of cards) {
        expect(c.year).toBeGreaterThanOrEqual(FIRST_YEAR);
        expect(c.year).toBeLessThanOrEqual(LAST_YEAR);
        expect(c.title.length).toBeGreaterThan(0);
      }
      expect(cards.at(-1)!.year).toBe(LAST_YEAR);
    });
    it(`${lang}: every card names where the event was reported, and shows no excerpt`, () => {
      for (const c of cards) {
        expect(c.source, c.eventId).not.toBeNull();
        expect(c.source!.publisher.length).toBeGreaterThan(0);
        expect(c.source!.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(Object.keys(c.source!).sort()).toEqual(['publishedAt', 'publisher', 'title']);
      }
    });
  }

  it('marks a card whose only source was written more than a year after the event', () => {
    for (const c of watchCards('en', PublicRepo)) {
      const day = (d: string) => Date.parse(d.length === 7 ? `${d}-01` : d.length === 4 ? `${d}-01-01` : d) / 86_400_000;
      const late = day(c.source!.publishedAt) - day(c.date) > 365;
      // 2000-04 is padded only for this arithmetic; a month-precision date can be off by up to 30 days.
      if (c.retrospective) expect(late || day(c.source!.publishedAt) - day(c.date) > 330, c.eventId).toBe(true);
      else expect(day(c.source!.publishedAt) - day(c.date), c.eventId).toBeLessThanOrEqual(365 + 31);
    }
  });

  it('keeps the recorded date precision (2000-04 is not padded to a day)', () => {
    const dissolved = watchCards('en', PublicRepo).find((c) => c.eventId === 'evt-2000-04-group-dissolved')!;
    expect(dissolved.date).toBe('2000-04');
  });
});

describe('Creditor management and motion verbs', () => {
  const model = buildBotanicalModel('en', PublicRepo);
  const transitions = cityTransitions(model, PublicRepo, 'en');
  const path = (key: string) => model.paths.find((p) => p.key === key)!;

  it('a recorded workout puts a building under management until its recorded workout exit', () => {
    const sales = path('daewoo-motor-sales'); // workout 1999-08-26, creditor control 1999-09-06, exit 2002-11
    expect(pathAt(sales, transitions, 1998).managed).toBe(false);
    expect(pathAt(sales, transitions, 1999).managed).toBe(true);
    expect(pathAt(sales, transitions, 2001).managed).toBe(true);
    expect(pathAt(sales, transitions, 2002).managed).toBe(false);
  });

  it('never infers a workout the archive does not record for that company (a subsidiary of a company under workout)', () => {
    const dsme = path('daewoo-shipbuilding'); // only its 2001 workout exit is recorded for the company itself
    expect(pathAt(dsme, transitions, 1999).managed).toBe(false);
  });

  it('the management mark is the archive: no building is managed unless a workout or creditor control is recorded for it', () => {
    for (const p of model.paths) {
      for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
        if (pathAt(p, transitions, y).managed) {
          expect(transitions.some((t) => t.key === p.key && t.year <= y && (t.type === 'workout' || t.type === 'creditor-control')), `${p.key} ${y}`).toBe(true);
        }
      }
    }
  });

  it('reports the types of the very year and picks one verb: split, then ended, then acquired', () => {
    const dsme = path('daewoo-shipbuilding');
    expect(pathAt(dsme, transitions, 2023).types).toContain('acquired');
    expect(pathAt(dsme, transitions, 2022).types).toEqual([]);
    expect(motionVerb(['split', 'acquired'])).toBe('split');
    expect(motionVerb(['liquidation'])).toBe('ended');
    expect(motionVerb(['bankruptcy', 'acquired'])).toBe('ended');
    expect(motionVerb(['acquired'])).toBe('acquired');
    expect(motionVerb(['merged'])).toBe('acquired');
    expect(motionVerb(['renamed'])).toBeNull();
    expect(motionVerb([])).toBeNull();
  });
});
