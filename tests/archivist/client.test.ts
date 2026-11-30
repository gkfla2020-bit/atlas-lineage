import { describe, expect, it } from 'vitest';
import { askRemote, type FetchLike } from '@/lib/archivist/client';
import { ask } from '@/lib/archivist/compose';

const answer = ask('Where is Daewoo International now?', 'en');
const ok = (body: unknown): FetchLike => async () => ({ ok: true, json: async () => body });

describe('askRemote', () => {
  it('returns mode and answer from a valid response and posts the contract body', async () => {
    let seen: { url: string; body: string } | null = null;
    const f: FetchLike = async (url, init) => { seen = { url, body: init.body }; return { ok: true, json: async () => ({ mode: 'llm', answer }) }; };
    const r = await askRemote(' q ', 'en', f);
    expect(r?.mode).toBe('llm');
    expect(r?.answer.text).toBe(answer.text);
    expect(seen).toEqual({ url: '/api/ask', body: JSON.stringify({ question: ' q ', lang: 'en' }) });
  });
  it('returns null for HTTP errors, bad bodies, thrown errors and timeouts', async () => {
    expect(await askRemote('q', 'en', async () => ({ ok: false, json: async () => ({}) }))).toBeNull();
    expect(await askRemote('q', 'en', ok({ mode: 'x', answer }))).toBeNull();
    expect(await askRemote('q', 'en', ok('<html>'))).toBeNull();
    expect(await askRemote('q', 'en', ok(null))).toBeNull();
    expect(await askRemote('q', 'en', async () => { throw new Error('offline'); })).toBeNull();
    const hang: FetchLike = (_u, init) => new Promise((_res, rej) => init.signal.addEventListener('abort', () => rej(new Error('aborted'))));
    expect(await askRemote('q', 'en', hang, 20)).toBeNull();
  });
});
