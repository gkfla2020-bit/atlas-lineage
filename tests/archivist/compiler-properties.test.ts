/** Spec 03 properties 8 and 9 for the grounded compiler. */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { ask, NOT_RECORDED } from '@/lib/archivist/compose';
import { eventById } from '@/lib/archive/load';

const SEEDS = ['Daewoo', 'DSME', 'Hanwha Ocean', '대우조선', 'POSCO', '1999', '2005', 'penalty', 'workout', 'now', 'where', 'when', '지금', '왜'];

describe('Property 8: compiler answers are fully cited', () => {
  it('every sentence of every answer cites a source that resolves to an archive event', () => {
    const q = fc.array(fc.oneof(fc.constantFrom(...SEEDS), fc.string({ maxLength: 12 })), { maxLength: 8 }).map((p) => p.join(' '));
    fc.assert(
      fc.property(q, fc.constantFrom('en' as const, 'ko' as const), (question, lang) => {
        const a = ask(question, lang);
        if (!a.matched) {
          expect(a.sentences).toHaveLength(0);
          expect(a.text).toBe(NOT_RECORDED[lang]);
          return;
        }
        expect(a.sentences.length).toBeGreaterThan(0);
        for (const s of a.sentences) {
          expect(s.text.length).toBeGreaterThan(0);
          expect(eventById.has(s.eventId)).toBe(true);
          expect(s.source.url).toMatch(/^https?:\/\//);
          expect(s.source.title.length).toBeGreaterThan(0);
        }
      }),
      { numRuns: 400 },
    );
  });
});

describe('Property 9: unknown subjects are not answered', () => {
  it('a question with no entity, alias, year or topic word gets the not-recorded notice', () => {
    // Greek letters and symbols: no archive name, alias, keyword or four-digit year can occur.
    const alien = fc.stringMatching(/^[α-ω☀-⛿ ]{1,40}$/);
    fc.assert(
      fc.property(alien, fc.constantFrom('en' as const, 'ko' as const), (question, lang) => {
        const a = ask(question, lang);
        expect(a.matched).toBe(false);
        expect(a.sentences).toHaveLength(0);
        expect(a.text).toBe(NOT_RECORDED[lang]);
      }),
      { numRuns: 300 },
    );
  });
});
