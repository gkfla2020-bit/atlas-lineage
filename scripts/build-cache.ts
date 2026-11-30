/**
 * Builds data/cache/answers.json: each representative question in each language, answered once ahead of time.
 *   npx tsx scripts/build-cache.ts                                  rule-based answers only (no network)
 *   ARCHIVIST_LLM=bedrock BEDROCK_MODEL_ID=<id> npx tsx scripts/build-cache.ts   the model words the answers; the citation guard still decides
 * The model id is read from the environment and never written to the repository.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { ask } from '../lib/archivist/compose';
import { REPRESENTATIVE } from '../lib/archivist/questions';
import { cacheKey, type CacheEntry, type CacheFile } from '../lib/archivist/cache';
import { currentArchiveHash } from '../backend/api/archive-hash';
import { makeAnswerWithModel } from '../backend/api/model-path';
import { BedrockLLM } from '../backend/api/bedrock';

const modelId = process.env.BEDROCK_MODEL_ID;
const useModel = process.env.ARCHIVIST_LLM === 'bedrock' && !!modelId;
const viaModel = useModel ? makeAnswerWithModel(new BedrockLLM(modelId!, process.env.BEDROCK_REGION ?? 'ap-northeast-2')) : null;

const seen = new Set<string>();
const entries: CacheEntry[] = [];
for (const q of REPRESENTATIVE) {
  for (const lang of ['en', 'ko'] as const) {
    const question = q[lang];
    if (seen.has(cacheKey(lang, question))) continue;
    seen.add(cacheKey(lang, question));
    let wording: CacheEntry['wording'] = 'compiler';
    let answer = ask(question, lang);
    if (viaModel && answer.matched) {
      try {
        const r = await viaModel({ question, lang });
        if (r) { answer = r.answer; wording = 'llm'; }
      } catch (e) {
        console.error(`model failed for "${question}": ${(e as Error).message}`);
      }
    }
    entries.push({ lang, question, wording, answer });
    console.log(`${lang} ${wording.padEnd(8)} ${answer.matched ? 'answer ' : 'refusal'} ${question}`);
  }
}
const file: CacheFile = { archiveHash: currentArchiveHash(), generatedAt: new Date().toISOString(), entries };
mkdirSync('data/cache', { recursive: true });
writeFileSync('data/cache/answers.json', JSON.stringify(file, null, 1) + '\n');
console.log(`wrote data/cache/answers.json: ${entries.length} entries (${entries.filter((e) => e.wording === 'llm').length} worded by the model)`);
