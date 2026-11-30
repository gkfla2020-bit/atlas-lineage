import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { guardAnswer } from '@/lib/archivist/guard';
import { numberTokens } from '@/lib/archivist/facts';
import type { PromptFact } from '@/lib/archivist/contract';

const facts: PromptFact[] = [
  { id: 'F:a', text: 'Hanwha completed the takeover on 8 March 2023.', numbers: ['8', '3', '2023', '03', '08'].map((n) => n.replace(/^0+(?=\d)/, '')) },
  { id: 'F:b', text: 'Daewoo was liquidated in 2005.', numbers: ['2005'] },
];

describe('guardAnswer', () => {
  it('accepts cited, grounded sentences and strips the markers', () => {
    const g = guardAnswer('Hanwha took over the yard in 2023 [F:a]. Daewoo was liquidated in 2005 [F:b].', facts);
    expect(g).toEqual({ ok: true, sentences: [{ text: 'Hanwha took over the yard in 2023.', factIds: ['F:a'] }, { text: 'Daewoo was liquidated in 2005.', factIds: ['F:b'] }] });
  });
  it('rejects empty, uncited, foreign-id and ungrounded-number drafts', () => {
    expect(guardAnswer('   ', facts)).toEqual({ ok: false, reason: 'empty' });
    expect(guardAnswer('Hanwha took over in 2023 [F:a]. It grew fast.', facts)).toEqual({ ok: false, reason: 'uncited-sentence' });
    expect(guardAnswer('Hanwha took over in 2023 [F:zzz].', facts)).toEqual({ ok: false, reason: 'unknown-fact' });
    expect(guardAnswer('Hanwha took over in 2024 [F:a].', facts)).toEqual({ ok: false, reason: 'ungrounded-number' });
    expect(guardAnswer('It was 2005 [F:a].', facts)).toEqual({ ok: false, reason: 'ungrounded-number' }); // 2005 is in F:b, not the cited F:a
  });
  it('does not take digits inside a fact id for numbers', () => {
    expect(guardAnswer('It happened [F:a].', [{ id: 'F:a', text: 't', numbers: [] }]).ok).toBe(true);
  });
  it('ids with digits are fine', () => {
    expect(guardAnswer('Done [F:evt-2023-x].', [{ id: 'F:evt-2023-x', text: 't', numbers: [] }]).ok).toBe(true);
  });
  it('Property 5: any draft is rejected or every sentence carries a supplied id and only grounded numbers', () => {
    const noise = fc.stringMatching(/^[A-Za-z0-9 .,!?\[\]:\-]{0,80}$/);
    const draft = fc.array(fc.oneof(noise, fc.constantFrom(' [F:a]', ' [F:b]', ' [F:q]', '.', ' 2023', ' 1999')), { maxLength: 12 }).map((p) => p.join(''));
    fc.assert(
      fc.property(draft, (d) => {
        const g = guardAnswer(d, facts);
        if (!g.ok) return;
        expect(g.sentences.length).toBeGreaterThan(0);
        for (const s of g.sentences) {
          expect(s.factIds.length).toBeGreaterThan(0);
          const allowed = new Set(s.factIds.flatMap((id) => facts.find((f) => f.id === id)!.numbers));
          for (const id of s.factIds) expect(facts.some((f) => f.id === id)).toBe(true);
          for (const n of numberTokens(s.text)) expect(allowed.has(n)).toBe(true);
          expect(s.text).not.toMatch(/\[F:/);
        }
      }),
      { numRuns: 500 },
    );
  });
});

describe('numberTokens', () => {
  it('normalizes commas and leading zeros', () => {
    expect(numberTokens('1,200 won on 2023-03-08')).toEqual(['1200', '2023', '3', '8']);
  });
});
