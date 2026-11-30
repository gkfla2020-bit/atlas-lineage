/**
 * The model path of /api/ask: retrieve facts with the grounded compiler, ask the model to phrase an answer,
 * and show it only if the citation guard accepts it. Returns null (the compiler answers) on any doubt.
 */
import { ask } from '@/lib/archivist/compose';
import type { ArchivistAnswer } from '@/lib/archivist/compose';
import type { ArchivistLLM, AskRequest } from '@/lib/archivist/contract';
import { factsFromAnswer } from '@/lib/archivist/facts';
import { guardAnswer } from '@/lib/archivist/guard';
import { NOT_RECORDED_TOKEN } from '@/lib/archivist/prompt';

export function makeAnswerWithModel(llm: ArchivistLLM) {
  return async (req: AskRequest): Promise<{ answer: ArchivistAnswer; tokens: number } | null> => {
    const base = ask(req.question, req.lang);
    if (!base.matched || base.sentences.length === 0) return null; // nothing to ground on: keep the compiler's refusal or notice
    const facts = factsFromAnswer(base);
    const out = await llm.complete({ question: req.question, lang: req.lang, facts });
    if (out.text.trim() === NOT_RECORDED_TOKEN) return null;
    const g = guardAnswer(out.text, facts);
    if (!g.ok) return null;
    const byId = new Map(facts.map((f) => [f.id, f]));
    const sentences = g.sentences.map((s) => ({ ...byId.get(s.factIds[0]!)!.sentence, text: s.text }));
    return { answer: { ...base, sentences, text: sentences.map((s) => s.text).join(' ') }, tokens: out.tokens };
  };
}
