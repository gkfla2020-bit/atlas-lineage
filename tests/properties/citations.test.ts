import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { citationsOf, daewoo, verificationFor } from '@/lib/archive/load';
import type { VerificationRecord } from '@/lib/archive/archive-types';
import type { SourceArticle } from '@/lib/types';

const article = fc.record({
  id: fc.string({ minLength: 1, maxLength: 12 }),
  title: fc.string(),
  publishedAt: fc.constant('2000-01-01'),
  url: fc.constant('https://example.invalid/a'),
  lang: fc.constantFrom('en' as const, 'ko' as const),
  byline: fc.constant(null),
  wire: fc.constantFrom('yonhap' as const, null),
  excerpt: fc.option(fc.string({ minLength: 1, maxLength: 40 }), { nil: null }),
  wireSummary: fc.option(fc.record({ en: fc.string(), ko: fc.string() }), { nil: null }),
  editorNote: fc.constant(null),
  kind: fc.constantFrom('contemporary' as const, 'retrospective' as const),
}) as fc.Arbitrary<SourceArticle>;

const anyEvent = fc.record({
  sourceArticle: article,
  additionalSources: fc.array(article, { maxLength: 4 }),
});

describe('P4: the derived citation view', () => {
  it('equals sourceArticle followed by additionalSources for every event in daewoo.json', () => {
    expect(daewoo.events.length).toBeGreaterThan(0);
    fc.assert(
      fc.property(fc.constantFrom(...daewoo.events), (e) => {
        const view = citationsOf(e);
        const stored = [e.sourceArticle, ...e.additionalSources];
        expect(view.map((v) => v.doc_id)).toEqual(stored.map((s) => s.id));
        expect(view.map((v) => v.url)).toEqual(stored.map((s) => s.url));
        expect(view.map((v) => v.wireSummary)).toEqual(stored.map((s) => s.wireSummary));
      }),
    );
  });

  it('carries no excerpt on a wire story in daewoo.json, in the data and in the view', () => {
    fc.assert(
      fc.property(fc.constantFrom(...daewoo.events), (e) => {
        const stored = [e.sourceArticle, ...e.additionalSources];
        const view = citationsOf(e);
        stored.forEach((s, i) => {
          if (s.wire) {
            expect(s.excerpt).toBeNull();
            expect(view[i]!.excerpt).toBeNull();
          }
        });
      }),
    );
  });

  it('keeps the order and drops the excerpt of a wire story for any generated event', () => {
    fc.assert(
      fc.property(anyEvent, (e) => {
        const view = citationsOf(e);
        const stored = [e.sourceArticle, ...e.additionalSources];
        expect(view.map((v) => v.doc_id)).toEqual(stored.map((s) => s.id));
        stored.forEach((s, i) => {
          expect(view[i]!.excerpt).toBe(s.wire ? null : s.excerpt);
          if (s.wire) expect(view[i]!.excerpt).toBeNull();
        });
      }),
    );
  });

  it('is "none" for every citation while no verification record exists', () => {
    fc.assert(
      fc.property(fc.constantFrom(...daewoo.events), (e) => {
        expect(citationsOf(e).every((v) => v.status === 'none')).toBe(true);
      }),
    );
  });
});

describe('verificationFor', () => {
  it('answers "matched" only for a record whose excerpt check is 일치', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 8 }), (check) => {
        const records: VerificationRecord[] = [{ id: 's1', excerptCheck: check }];
        expect(verificationFor('s1', records)).toBe(check === '일치' ? 'matched' : 'unmatched');
        expect(verificationFor('s2', records)).toBe('none');
      }),
    );
  });

  it('answers "none" when no records are passed in', () => {
    expect(verificationFor('sed-12499840')).toBe('none');
  });
});
