/**
 * Starter evaluation set for "Ask the archive" (docs/design/archivist/README.md §4).
 * Pass rule: every answer sentence cites a resolvable source; every refuse case refuses;
 * at least 80% of answerable cases answer; each answer returns in under 300 ms.
 */
import { describe, expect, it } from 'vitest';
import { ask, findDate, findEntity } from '@/lib/archivist/compose';
import { eventById } from '@/lib/archive/load';

const ANSWER: { q: string; mustInclude: RegExp }[] = [
  { q: 'Where is Daewoo Shipbuilding & Marine Engineering now?', mustInclude: /Hanwha/i },
  { q: 'Where is Daewoo International now?', mustInclude: /POSCO/i },
  { q: 'When did Hanwha complete its takeover of DSME?', mustInclude: /2023|Hanwha/i },
  { q: 'What happened on 26 August 1999?', mustInclude: /workout/i },
  { q: 'What happened to Daewoo Corporation?', mustInclude: /liquidat/i },
  { q: 'What penalty did the Supreme Court order in 2005?', mustInclude: /trillion|won|penalt/i },
  { q: 'Who set up the company the group started from?', mustInclude: /1967|Kim/i },
  // 2026-11-30: the team review data (merged 2026-11-27) records Daewoo Capital's path (Aju Capital, Woori), so this is no longer a refuse case.
  { q: 'Where is Daewoo Capital now?', mustInclude: /Aju|Woori/i },
];
const REFUSE = [
  'Where is Daewoo Telecom now?',
  "What is Hanwha Ocean's market value?",
  'Will the penalties ever be collected?',
  'Which company bought Daewoo Motor Sales?',
];

describe('ask the archive: evaluation set', () => {
  for (const c of ANSWER) {
    it(`answers: ${c.q}`, () => {
      const t0 = performance.now();
      const a = ask(c.q, 'en');
      expect(performance.now() - t0).toBeLessThan(300);
      expect(a.matched).toBe(true);
      expect(a.text).toMatch(c.mustInclude);
    });
  }
  for (const q of REFUSE) {
    it(`refuses: ${q}`, () => {
      const a = ask(q, 'en');
      expect(a.matched).toBe(false);
      expect(a.sentences).toHaveLength(0);
      expect((a.notes ?? []).length).toBeGreaterThan(0);
    });
  }
  it('every answer sentence cites a resolvable source', () => {
    for (const q of [...ANSWER.map((c) => c.q), 'Why did the Daewoo Group collapse in 1999?', '대우자동차는 어떻게 됐나요?']) {
      for (const lang of ['en', 'ko'] as const) {
        const a = ask(q, lang);
        for (const s of a.sentences) {
          expect(eventById.has(s.eventId)).toBe(true);
          expect(s.source.url).toMatch(/^https?:\/\//);
          expect(s.text.length).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('question understanding', () => {
  it('prefers the longest company name', () => {
    expect(findEntity('Which company bought Daewoo Motor Sales?')).toBe('daewoo-motor-sales');
    expect(findEntity('How did Daewoo Motor become GM Korea?')).toBe('daewoo-motor');
    expect(findEntity('한화오션은 어디서 왔나요')).toBe('daewoo-shipbuilding');
  });
  it('does not match the bare group name', () => {
    expect(findEntity('Tell me about Daewoo')).toBeNull();
  });
  it('reads dates in English, Korean and ISO form', () => {
    expect(findDate('26 August 1999')).toBe('1999-08-26');
    expect(findDate('1999년 8월 26일에 무슨 일이')).toBe('1999-08-26');
    expect(findDate('in 2005')).toBe('2005');
  });
  it('refuses an empty question and an unknown topic', () => {
    expect(ask('', 'en').matched).toBe(false);
    expect(ask('What is the weather in Seoul?', 'en').matched).toBe(false);
  });
});
