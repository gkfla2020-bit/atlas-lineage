/**
 * Browser side of /api/ask. Returns the server's answer, or null on ANY problem (no endpoint, 429, bad JSON,
 * timeout, network error) so the caller answers with the local grounded compiler (spec 03, Requirement 6.1).
 */
import type { Lang } from '@/lib/types';
import { ASK_PATH, type AskMode, type AskResponse } from './contract';
import type { ArchivistAnswer } from './compose';

export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal }) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

function isResponse(x: unknown): x is AskResponse {
  const r = x as AskResponse | null;
  return !!r && typeof r === 'object' && ['cache', 'llm', 'grounded-compiler'].includes(r.mode) && !!r.answer && typeof r.answer.matched === 'boolean' && Array.isArray(r.answer.sentences);
}

export async function askRemote(question: string, lang: Lang, fetchImpl: FetchLike = fetch as unknown as FetchLike, timeoutMs = 8000): Promise<{ mode: AskMode; answer: ArchivistAnswer } | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(ASK_PATH, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, lang }), signal: ctl.signal });
    if (!res.ok) return null;
    const body = await res.json();
    return isResponse(body) ? { mode: body.mode, answer: body.answer } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
