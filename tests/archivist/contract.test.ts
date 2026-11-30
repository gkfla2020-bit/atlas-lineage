import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { ASK_MAX_CHARS, ASK_ERROR_STATUS, FakeLLM, parseAskRequest, type AskErrorCode } from '@/lib/archivist/contract';

describe('parseAskRequest', () => {
  it('accepts a valid request and trims the question', () => {
    expect(parseAskRequest({ question: '  Where is DSME now? ', lang: 'en' })).toEqual({ ok: true, value: { question: 'Where is DSME now?', lang: 'en' } });
  });
  it.each([
    [null, 'bad-request'],
    ['text', 'bad-request'],
    [{ lang: 'en' }, 'bad-request'],
    [{ question: 5, lang: 'en' }, 'bad-request'],
    [{ question: '   ', lang: 'en' }, 'bad-request'],
    [{ question: 'x' }, 'bad-request'],
    [{ question: 'x', lang: 'fr' }, 'unsupported-lang'],
    [{ question: 'x', lang: 'ja' }, 'unsupported-lang'],
    [{ question: 'x'.repeat(ASK_MAX_CHARS + 1), lang: 'en' }, 'too-long'],
  ])('rejects %j as %s', (body, error) => {
    expect(parseAskRequest(body)).toEqual({ ok: false, error });
  });
  it('accepts exactly the maximum length', () => {
    expect(parseAskRequest({ question: 'x'.repeat(ASK_MAX_CHARS), lang: 'ko' }).ok).toBe(true);
  });
  it('never throws and every error has a status', () => {
    fc.assert(
      fc.property(fc.anything(), (body) => {
        const r = parseAskRequest(body);
        if (!r.ok) expect(ASK_ERROR_STATUS[r.error as AskErrorCode]).toBeGreaterThanOrEqual(400);
        else expect(r.value.question.length).toBeLessThanOrEqual(ASK_MAX_CHARS);
      }),
    );
  });
});

describe('FakeLLM', () => {
  const input = { question: 'q', lang: 'en' as const, facts: [] };
  it('returns the script and records the call', async () => {
    const llm = new FakeLLM('A. [F:x]', 7);
    expect(await llm.complete(input)).toEqual({ text: 'A. [F:x]', tokens: 7 });
    expect(llm.calls).toHaveLength(1);
  });
  it('throws when scripted to fail', async () => {
    await expect(new FakeLLM(new Error('down')).complete(input)).rejects.toThrow('down');
  });
});
