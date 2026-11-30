/**
 * Facts: the unit of grounding (spec 03). A fact is one vetted sentence from the archive with exactly the
 * source behind it. Retrieval is the grounded compiler's own matching, so the model can only be shown
 * records the archive already answers with; it never searches by itself.
 */
import type { ArchivistAnswer, ArchivistSentence } from './compose';
import type { PromptFact } from './contract';

export interface Fact extends PromptFact {
  /** The compiler's cited sentence this fact came from; used to attach the citation to a guarded model sentence. */
  sentence: ArchivistSentence;
}

export const factId = (eventId: string) => `F:${eventId}`;

/** Digit tokens as written, commas removed ("1,200" and "1200" are the same number). */
export function numberTokens(text: string): string[] {
  return (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((t) => t.replace(/,/g, '').replace(/^0+(?=\d)/, ''));
}

/** The facts behind a compiler answer. Numbers allowed in a model sentence = those in the summary, the cited excerpt, title and dates. */
export function factsFromAnswer(answer: ArchivistAnswer): Fact[] {
  const seen = new Set<string>();
  const out: Fact[] = [];
  for (const s of answer.sentences) {
    const id = factId(s.eventId);
    if (seen.has(id)) continue;
    seen.add(id);
    const basis = [s.text, s.source.excerpt ?? '', s.source.title ?? '', s.source.publishedAt ?? '', ...s.dateBasis.map((c) => c.date)].join(' ');
    out.push({ id, text: s.text, numbers: [...new Set(numberTokens(basis))], sentence: s });
  }
  return out;
}
