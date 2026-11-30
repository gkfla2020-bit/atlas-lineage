import { describe, expect, it } from 'vitest';
import { handleAsk, type AskDeps } from '../../backend/api/handle';
import { DailyTokenBudget, SlidingWindowLimiter } from '../../backend/api/limits';
import { ask } from '@/lib/archivist/compose';

const mk = (over: Partial<AskDeps> = {}): AskDeps => ({ limiter: new SlidingWindowLimiter(10), budget: new DailyTokenBudget(1000), ...over });
const post = (body: unknown, now = 0, ip = '1.1.1.1') => ({ method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), ip, now });
const Q = { question: 'Where is Daewoo Shipbuilding & Marine Engineering now?', lang: 'en' };

describe('handleAsk', () => {
  it('answers with the grounded compiler by default', async () => {
    const r = await handleAsk(post(Q), mk());
    expect(r.status).toBe(200);
    const b = JSON.parse(r.body);
    expect(b.mode).toBe('grounded-compiler');
    expect(b.answer.text).toBe(ask(Q.question, 'en').text);
  });
  it('rejects non-POST, bad JSON, long and unsupported input', async () => {
    expect((await handleAsk({ ...post(Q), method: 'GET' }, mk())).status).toBe(405);
    expect((await handleAsk(post('{nope'), mk())).status).toBe(400);
    expect((await handleAsk(post({ question: 'x'.repeat(501), lang: 'en' }), mk())).status).toBe(413);
    expect((await handleAsk(post({ question: 'x', lang: 'fr' }), mk())).status).toBe(400);
  });
  it('answers 429 with Retry-After on the 11th request in a minute, then recovers', async () => {
    const deps = mk();
    for (let i = 0; i < 10; i++) expect((await handleAsk(post(Q, i * 1000), deps)).status).toBe(200);
    const r = await handleAsk(post(Q, 10_000), deps);
    expect(r.status).toBe(429);
    expect(Number(r.headers['retry-after'])).toBeGreaterThan(0);
    expect((await handleAsk(post(Q, 61_000), deps)).status).toBe(200);
    expect((await handleAsk(post(Q, 10_000, '2.2.2.2'), deps)).status).toBe(200);
  });
  it('uses the model answer when wired, and counts its tokens', async () => {
    const budget = new DailyTokenBudget(150);
    const answerWithModel: AskDeps['answerWithModel'] = async (req) => ({ answer: ask(req.question, req.lang), tokens: 100 });
    const deps = mk({ budget, answerWithModel });
    expect(JSON.parse((await handleAsk(post(Q), deps)).body).mode).toBe('llm');
    expect(JSON.parse((await handleAsk(post(Q, 1), deps)).body).mode).toBe('llm');
    expect(JSON.parse((await handleAsk(post(Q, 2), deps)).body).mode).toBe('grounded-compiler');
  });
  it('falls back to the compiler when the model path fails or is rejected', async () => {
    for (const answerWithModel of [async () => { throw new Error('down'); }, async () => null] as AskDeps['answerWithModel'][]) {
      expect(JSON.parse((await handleAsk(post(Q), mk({ answerWithModel }))).body).mode).toBe('grounded-compiler');
    }
  });
  it('resets the token budget at 00:00 UTC', async () => {
    const b = new DailyTokenBudget(10);
    b.add(10, Date.UTC(2026, 10, 30, 23, 59));
    expect(b.available(Date.UTC(2026, 10, 30, 23, 59))).toBe(false);
    expect(b.available(Date.UTC(2026, 11, 1, 0, 1))).toBe(true);
  });
});
