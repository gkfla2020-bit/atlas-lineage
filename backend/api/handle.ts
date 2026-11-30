/**
 * POST /api/ask, as a plain function (no AWS types) so tests call it directly.
 * Order: validate, rate limit, model answer if one is wired and the budget allows, else the grounded compiler.
 * The model path returns null on any failure or guard rejection, and the compiler answers instead (spec 03, 3.3).
 */
import { ask } from '@/lib/archivist/compose';
import { ASK_ERROR_STATUS, parseAskRequest, type AskErrorBody, type AskRequest, type AskResponse } from '@/lib/archivist/contract';
import type { ArchivistAnswer } from '@/lib/archivist/compose';
import type { DailyTokenBudget, SlidingWindowLimiter } from './limits';

export interface AskDeps {
  limiter: SlidingWindowLimiter;
  budget: DailyTokenBudget;
  /** Wired once facts and the citation guard exist (spec 03 tasks 1 and 3). Returns the guarded answer and tokens used, or null. */
  /** Pre-computed answer for a representative question, or null. Checked after validation and the rate limit, before any model call. */
  cache?: (req: AskRequest) => ArchivistAnswer | null;
  answerWithModel?: (req: AskRequest) => Promise<{ answer: ArchivistAnswer; tokens: number } | null>;
}

export interface AskInput { method: string; body: string | undefined; ip: string; now: number }
export interface AskOutput { status: number; headers: Record<string, string>; body: string }

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

function error(code: AskErrorBody['error'], retryAfterSec?: number): AskOutput {
  const body: AskErrorBody = retryAfterSec ? { error: code, retryAfterSec } : { error: code };
  const headers: Record<string, string> = { ...JSON_HEADERS };
  if (retryAfterSec) headers['retry-after'] = String(retryAfterSec);
  return { status: ASK_ERROR_STATUS[code], headers, body: JSON.stringify(body) };
}

export async function handleAsk(input: AskInput, deps: AskDeps): Promise<AskOutput> {
  if (input.method !== 'POST') return { status: 405, headers: { ...JSON_HEADERS, allow: 'POST' }, body: JSON.stringify({ error: 'bad-request' }) };
  let json: unknown;
  try { json = input.body ? JSON.parse(input.body) : null; } catch { return error('bad-request'); }
  const parsed = parseAskRequest(json);
  if (!parsed.ok) return error(parsed.error);
  const wait = deps.limiter.check(input.ip, input.now);
  if (wait > 0) return error('rate-limited', wait);

  const req = parsed.value;
  const hit = deps.cache?.(req);
  if (hit) return { status: 200, headers: JSON_HEADERS, body: JSON.stringify({ mode: 'cache', answer: hit } satisfies AskResponse) };
  let response: AskResponse | null = null;
  if (deps.answerWithModel && deps.budget.available(input.now)) {
    try {
      const r = await deps.answerWithModel(req);
      if (r) { deps.budget.add(r.tokens, input.now); response = { mode: 'llm', answer: r.answer }; }
    } catch { /* fall through to the compiler */ }
  }
  response ??= { mode: 'grounded-compiler', answer: ask(req.question, req.lang) };
  return { status: 200, headers: JSON_HEADERS, body: JSON.stringify(response) };
}
