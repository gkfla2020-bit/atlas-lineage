/**
 * Citation guard (spec 03, Requirement 3.2 and Property 5). A model draft is shown only if every sentence
 * carries a [F:<id>] marker for a fact we supplied, and every number in it appears in the cited facts.
 * Anything else is rejected and the grounded compiler answers instead. The raw draft never reaches the client.
 */
import type { PromptFact } from './contract';
import { numberTokens } from './facts';

export type GuardReject = 'empty' | 'uncited-sentence' | 'unknown-fact' | 'ungrounded-number';
export type GuardResult =
  | { ok: true; sentences: { text: string; factIds: string[] }[] }
  | { ok: false; reason: GuardReject };

const MARKER = /\[(F:[A-Za-z0-9_\-]+)\]/g;

/** A sentence ends at . ? ! 。 followed by whitespace or the end. Markers sit before the final stop: "Text [F:a]." */
function split(draft: string): string[] {
  return draft.split(/(?<=[.?!。])(?:\s+|$)/).map((s) => s.trim()).filter(Boolean);
}

export function guardAnswer(draft: string, facts: PromptFact[]): GuardResult {
  const byId = new Map(facts.map((f) => [f.id, f]));
  const parts = split(draft);
  if (parts.length === 0) return { ok: false, reason: 'empty' };
  const sentences: { text: string; factIds: string[] }[] = [];
  for (const part of parts) {
    const ids = [...part.matchAll(MARKER)].map((m) => m[1]!);
    if (ids.length === 0) return { ok: false, reason: 'uncited-sentence' };
    if (ids.some((id) => !byId.has(id))) return { ok: false, reason: 'unknown-fact' };
    const text = part.replace(MARKER, '').replace(/\s+([.?!。,])/g, '$1').replace(/\s{2,}/g, ' ').trim();
    if (!text || /^[.?!。]+$/.test(text)) return { ok: false, reason: 'uncited-sentence' };
    const allowed = new Set(ids.flatMap((id) => byId.get(id)!.numbers));
    if (numberTokens(text).some((n) => !allowed.has(n))) return { ok: false, reason: 'ungrounded-number' };
    sentences.push({ text, factIds: [...new Set(ids)] });
  }
  return { ok: true, sentences };
}
