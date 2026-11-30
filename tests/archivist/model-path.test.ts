import { describe, expect, it } from 'vitest';
import { ask } from '@/lib/archivist/compose';
import { FakeLLM } from '@/lib/archivist/contract';
import { factsFromAnswer } from '@/lib/archivist/facts';
import { buildUserMessage } from '@/lib/archivist/prompt';
import { makeAnswerWithModel } from '../../backend/api/model-path';

const req = { question: 'Where is Daewoo Shipbuilding & Marine Engineering now?', lang: 'en' as const };
const base = ask(req.question, req.lang);
const facts = factsFromAnswer(base);

describe('facts', () => {
  it('one fact per cited event, each with a source and an id', () => {
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) {
      expect(f.id).toMatch(/^F:/);
      expect(f.sentence.source.url).toBeTruthy();
      expect(f.text).toBe(f.sentence.text);
    }
  });
});

describe('prompt', () => {
  it('wraps facts and question as data', () => {
    const m = buildUserMessage({ ...req, facts });
    expect(m).toContain('<facts>');
    expect(m).toContain(facts[0]!.id);
    expect(m).toContain('<question>');
  });
});

describe('makeAnswerWithModel', () => {
  it('shows a guarded model answer with the fact\'s own citation', async () => {
    const f = facts[0]!;
    const llm = new FakeLLM(`${f.text.replace(/[.]$/, '')} [${f.id}].`, 321);
    const r = await makeAnswerWithModel(llm)(req);
    expect(r).not.toBeNull();
    expect(r!.tokens).toBe(321);
    expect(r!.answer.sentences[0]!.source.url).toBe(f.sentence.source.url);
    expect(llm.calls[0]!.facts.map((x) => x.id)).toEqual(facts.map((x) => x.id));
  });
  it('returns null when the draft is uncited, has a new number, says NOT_RECORDED, or the call fails', async () => {
    expect(await makeAnswerWithModel(new FakeLLM('Hanwha owns it.'))(req)).toBeNull();
    expect(await makeAnswerWithModel(new FakeLLM(`It happened in 1234 [${facts[0]!.id}].`))(req)).toBeNull();
    expect(await makeAnswerWithModel(new FakeLLM('NOT_RECORDED'))(req)).toBeNull();
    await expect(makeAnswerWithModel(new FakeLLM(new Error('down')))(req)).rejects.toThrow('down');
  });
  it('does not call the model when the archive has nothing to ground on', async () => {
    const llm = new FakeLLM('x [F:y].');
    expect(await makeAnswerWithModel(llm)({ question: 'Will the stock rise tomorrow?', lang: 'en' })).toBeNull();
    expect(llm.calls).toHaveLength(0);
  });
});
