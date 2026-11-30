/**
 * AWS Lambda entry (Function URL, payload format 2.0). Thin: it adapts the event and calls handleAsk.
 * Environment: ARCHIVIST_LLM=bedrock turns the model path on, BEDROCK_MODEL_ID, BEDROCK_REGION, ARCHIVIST_DAILY_TOKENS (default 200000).
 */
import { ASK_RATE_PER_MIN } from '@/lib/archivist/contract';
import { BedrockLLM } from './bedrock';
import cacheFile from '../../data/cache/answers.json';
import { makeCacheLookup, type CacheFile } from '@/lib/archivist/cache';
import { currentArchiveHash } from './archive-hash';
import { handleAsk } from './handle';
import { makeAnswerWithModel } from './model-path';
import { DailyTokenBudget, SlidingWindowLimiter } from './limits';

interface FunctionUrlEvent {
  requestContext: { http: { method: string; sourceIp: string } };
  headers?: Record<string, string | undefined>;
  body?: string;
  isBase64Encoded?: boolean;
}

// The model path is on only when ARCHIVIST_LLM=bedrock and BEDROCK_MODEL_ID names the model; without an id it stays off.
const modelId = process.env.BEDROCK_MODEL_ID;
const llm = process.env.ARCHIVIST_LLM === 'bedrock' && modelId
  ? new BedrockLLM(modelId, process.env.BEDROCK_REGION ?? process.env.AWS_REGION ?? 'ap-northeast-2')
  : null;

// Pre-computed answers; ignored when the archive changed after they were built (Requirement 5.2).
const lookup = makeCacheLookup(cacheFile as unknown as CacheFile, currentArchiveHash());

const deps = {
  cache: (req: { question: string; lang: 'en' | 'ko' | 'ja' | 'zh' }) => lookup(req.lang, req.question),
  limiter: new SlidingWindowLimiter(ASK_RATE_PER_MIN),
  budget: new DailyTokenBudget(Number(process.env.ARCHIVIST_DAILY_TOKENS ?? 200_000)),
  answerWithModel: llm ? makeAnswerWithModel(llm) : undefined,
};

export async function handler(event: FunctionUrlEvent) {
  const body = event.body && event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
  // CloudFront sits in front, so the caller is the first x-forwarded-for entry; it can be spoofed, which reserved concurrency bounds.
  const ip = event.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || event.requestContext.http.sourceIp;
  const out = await handleAsk({ method: event.requestContext.http.method, body, ip, now: Date.now() }, deps);
  return { statusCode: out.status, headers: out.headers, body: out.body };
}
