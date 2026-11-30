/**
 * The contract of "Ask the archive": what the browser sends, what comes back, what a model adapter
 * looks like. The web panel, the serverless handler (backend/api/ask.ts), the BBS and the tests all
 * import these types, so a change here breaks the build of every side that has not followed.
 * Isomorphic: no DOM, no Node, no AWS SDK (spec 03, Requirement 2.3 and steering tech.md).
 */
import type { Lang } from '@/lib/types';
import type { ArchivistAnswer } from './compose';

export const ASK_PATH = '/api/ask';
export const ASK_MAX_CHARS = 500;
export const ASK_RATE_PER_MIN = 10;
export const ASK_LANGS: readonly Lang[] = ['en', 'ko'];

/** POST /api/ask body. */
export interface AskRequest {
  question: string;
  lang: Lang;
}

/** cache = precomputed answer; llm = model answer that passed the citation guard; grounded-compiler = rule-based answer. */
export type AskMode = 'cache' | 'llm' | 'grounded-compiler';

/** 200 body. The answer has the same shape the local compiler returns, so the panel renders either. */
export interface AskResponse {
  mode: AskMode;
  answer: ArchivistAnswer;
}

export type AskErrorCode = 'bad-request' | 'too-long' | 'unsupported-lang' | 'rate-limited';

/** 4xx body. 429 also sends a Retry-After header; the same number is repeated here. */
export interface AskErrorBody {
  error: AskErrorCode;
  retryAfterSec?: number;
}

export const ASK_ERROR_STATUS: Record<AskErrorCode, number> = {
  'bad-request': 400,
  'too-long': 413,
  'unsupported-lang': 400,
  'rate-limited': 429,
};

export type ParsedAsk = { ok: true; value: AskRequest } | { ok: false; error: AskErrorCode };

/** Validates an untrusted JSON body. Never throws. The question is trimmed; empty counts as bad. */
export function parseAskRequest(body: unknown): ParsedAsk {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'bad-request' };
  const { question, lang } = body as Record<string, unknown>;
  if (typeof question !== 'string') return { ok: false, error: 'bad-request' };
  if (typeof lang !== 'string') return { ok: false, error: 'bad-request' };
  if (!(ASK_LANGS as readonly string[]).includes(lang)) return { ok: false, error: 'unsupported-lang' };
  const q = question.trim();
  if (q.length === 0) return { ok: false, error: 'bad-request' };
  if (q.length > ASK_MAX_CHARS) return { ok: false, error: 'too-long' };
  return { ok: true, value: { question: q, lang: lang as Lang } };
}

/** One sentence the model may cite: our own text plus exactly the sources behind it. */
export interface PromptFact {
  id: string;
  text: string;
  /** Numeric tokens (years, amounts) that appear in the cited excerpts; the guard allows only these. */
  numbers: string[];
}

export interface LLMInput {
  question: string;
  lang: Lang;
  facts: PromptFact[];
}

export interface LLMOutput {
  /** Draft with [F:<id>] markers after each sentence. Never shown before the guard accepts it. */
  text: string;
  /** Input plus output tokens, for the daily budget. */
  tokens: number;
}

/** A model adapter. BedrockLLM (backend/api) and FakeLLM (tests, local dev) both implement this. */
export interface ArchivistLLM {
  complete(input: LLMInput): Promise<LLMOutput>;
}

/** Scripted stand-in: returns the scripted text, or throws when scripted to fail. */
export class FakeLLM implements ArchivistLLM {
  calls: LLMInput[] = [];
  constructor(private readonly script: string | ((input: LLMInput) => string) | Error, private readonly tokens = 100) {}
  async complete(input: LLMInput): Promise<LLMOutput> {
    this.calls.push(input);
    if (this.script instanceof Error) throw this.script;
    const text = typeof this.script === 'function' ? this.script(input) : this.script;
    return { text, tokens: this.tokens };
  }
}
