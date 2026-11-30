/**
 * AWS Lambda entry (Function URL, payload format 2.0). Thin: it adapts the event and calls handleAsk.
 * Environment: ARCHIVIST_DAILY_TOKENS (default 200000). The model path is wired in a later change.
 */
import { ASK_RATE_PER_MIN } from '@/lib/archivist/contract';
import { handleAsk } from './handle';
import { DailyTokenBudget, SlidingWindowLimiter } from './limits';

interface FunctionUrlEvent {
  requestContext: { http: { method: string; sourceIp: string } };
  headers?: Record<string, string | undefined>;
  body?: string;
  isBase64Encoded?: boolean;
}

const deps = {
  limiter: new SlidingWindowLimiter(ASK_RATE_PER_MIN),
  budget: new DailyTokenBudget(Number(process.env.ARCHIVIST_DAILY_TOKENS ?? 200_000)),
};

export async function handler(event: FunctionUrlEvent) {
  const body = event.body && event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
  // CloudFront sits in front, so the caller is the first x-forwarded-for entry; it can be spoofed, which reserved concurrency bounds.
  const ip = event.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || event.requestContext.http.sourceIp;
  const out = await handleAsk({ method: event.requestContext.http.method, body, ip, now: Date.now() }, deps);
  return { statusCode: out.status, headers: out.headers, body: out.body };
}
