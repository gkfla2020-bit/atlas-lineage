import { describe, expect, it } from 'vitest';
import file from '../../data/cache/answers.json';
import { ask } from '@/lib/archivist/compose';
import { cacheKey, makeCacheLookup, normalizeQuestion, type CacheFile } from '@/lib/archivist/cache';
import { factsFromAnswer, numberTokens } from '@/lib/archivist/facts';
import { REPRESENTATIVE } from '@/lib/archivist/questions';
import { currentArchiveHash } from '../../backend/api/archive-hash';
import { handleAsk, type AskDeps } from '../../backend/api/handle';
import { DailyTokenBudget, SlidingWindowLimiter } from '../../backend/api/limits';

const cache = file as unknown as CacheFile;

describe('cache lookup', () => {
  it('ignores case, punctuation and spacing', () => {
    expect(normalizeQuestion("  Where is  DSME now?? ")).toBe('where is dsme now');
    expect(cacheKey('en', 'Who was Kim Woo-choong?')).toBe(cacheKey('en', 'who was kim woo choong'));
    expect(normalizeQuestion('㈜대우는 어떻게 됐나요?')).toBe(normalizeQuestion('(주)대우는 어떻게 됐나요'));
  });
  it('is disabled when the archive changed after the cache was built', () => {
    const q = cache.entries[0]!;
    expect(makeCacheLookup(cache, 'other-hash')(q.lang, q.question)).toBeNull();
    expect(makeCacheLookup({ ...cache, archiveHash: 'h' }, 'h')(q.lang, q.question)).toEqual(q.answer);
    expect(makeCacheLookup({ ...cache, archiveHash: 'h' }, 'h')('en', 'a question nobody cached')).toBeNull();
  });
});

describe('data/cache/answers.json', () => {
  it('was built from the current archive', () => {
    expect(cache.archiveHash).toBe(currentArchiveHash());
  });
  it('covers every representative question in both languages', () => {
    for (const lang of ['en', 'ko'] as const) {
      const keys = new Set(cache.entries.filter((e) => e.lang === lang).map((e) => cacheKey(lang, e.question)));
      for (const q of REPRESENTATIVE) expect(keys.has(cacheKey(lang, q[lang])), `${lang}: ${q[lang]}`).toBe(true);
      expect(keys.size).toBeGreaterThanOrEqual(15);
    }
  });
  it('every entry is grounded: rule-based entries equal the compiler, model-worded ones cite its events and add no number', () => {
    for (const e of cache.entries) {
      const base = ask(e.question, e.lang);
      if (e.wording === 'compiler') {
        expect(e.answer, e.question).toEqual(JSON.parse(JSON.stringify(base)));
        continue;
      }
      expect(base.matched, e.question).toBe(true);
      const facts = new Map(factsFromAnswer(base).map((f) => [f.sentence.eventId, f]));
      expect(e.answer.sentences.length).toBeGreaterThan(0);
      for (const s of e.answer.sentences) {
        const f = facts.get(s.eventId);
        expect(f, `${e.question}: event ${s.eventId} is not in the compiler's facts`).toBeDefined();
        expect(s.source.url).toBe(f!.sentence.source.url);
        const allowed = new Set(f!.numbers);
        for (const n of numberTokens(s.text)) expect(allowed.has(n), `${e.question}: number ${n}`).toBe(true);
      }
    }
  });
});

describe('handleAsk with the cache', () => {
  const base = (over: Partial<AskDeps> = {}): AskDeps => ({ limiter: new SlidingWindowLimiter(10), budget: new DailyTokenBudget(1000), ...over });
  const post = (question: string) => ({ method: 'POST', body: JSON.stringify({ question, lang: 'en' }), ip: '1.1.1.1', now: 0 });
  it('answers a cached question as mode cache without calling the model', async () => {
    let called = 0;
    const lookup = makeCacheLookup(cache, currentArchiveHash());
    const deps = base({ cache: (r) => lookup(r.lang, r.question), answerWithModel: async () => { called++; return null; } });
    const r = await handleAsk(post(REPRESENTATIVE[0]!.en), deps);
    expect(JSON.parse(r.body).mode).toBe('cache');
    expect(called).toBe(0);
  });
  it('falls through to the compiler for a question that is not cached', async () => {
    const lookup = makeCacheLookup(cache, currentArchiveHash());
    const r = await handleAsk(post('What happened to Daewoo Heavy Industries?'), base({ cache: (q) => lookup(q.lang, q.question) }));
    expect(JSON.parse(r.body).mode).toBe('grounded-compiler');
  });
});
