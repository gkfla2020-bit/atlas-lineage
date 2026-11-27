/**
 * Step 1 데이터 형식 보강(공개 데이터만). data/groups/daewoo.json을 고쳐 쓴다.
 * - 사건마다 sources: [{doc_id, url, retrieved_at, quote, quote_hash}]와 verified를 덧붙인다.
 *   기존 sourceArticle / additionalSources는 그대로 둔다(목업 화면이 쓴다).
 * - 출처마다 retrieved_at(2026-11-20, 근거: 출처 대장)과 첫 발췌·발췌 해시를 덧붙인다.
 * 여러 번 돌려도 결과가 같다.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import type { Citation, RawLineageGroup } from '@/lib/types';

export const LEDGER_RETRIEVED_AT = '2026-11-20';
export const quoteHash = (q: string) => createHash('sha256').update(q.normalize('NFC'), 'utf8').digest('hex');

export function migrate(g: RawLineageGroup): RawLineageGroup {
  const byId = new Map(g.sources.map((s) => [s.id, s]));
  const ref = (c: Citation) => {
    const s = byId.get(c.source);
    if (!s) throw new Error(`unknown source ${c.source}`);
    const quote = c.excerpt ? c.excerpt.normalize('NFC') : null;
    // 수집 시점은 출처 레코드가 들고 있는 값을 따른다(2026-11-20 대장 · 2026-11-24 재수집).
    return { doc_id: s.id, url: s.url, retrieved_at: s.retrieved_at ?? LEDGER_RETRIEVED_AT, quote, quote_hash: quote ? quoteHash(quote) : null };
  };
  const firstQuote = new Map<string, string>();
  const note = (c: Citation) => {
    if (c.excerpt && !firstQuote.has(c.source)) firstQuote.set(c.source, c.excerpt.normalize('NFC'));
  };
  const events = g.events.map((e) => {
    [e.sourceArticle, ...e.additionalSources].forEach(note);
    // 한 사건이 같은 문서를 여러 번 인용해도 sources 참조는 문서당 1건으로 모은다.
    const sources: ReturnType<typeof ref>[] = [];
    const seen = new Set<string>();
    for (const c of [e.sourceArticle, ...e.additionalSources]) {
      if (seen.has(c.source)) continue;
      seen.add(c.source);
      sources.push(ref(c));
    }
    // 인계 세션에서 모든 출처를 받아 확인했다(출처 대장). 열람 확인 = true.
    return { ...e, sources, verified: sources.length > 0 };
  });
  for (const a of g.affiliates) {
    a.membershipEvidence.forEach(note);
    a.successor?.evidence.forEach(note);
  }
  Object.values(g.eraEvidence).forEach((v) => v?.forEach(note));
  g.founder?.evidence.forEach(note);
  g.chairman?.evidence.forEach(note);
  const sources = g.sources.map((s) => {
    const quote = s.quote ?? firstQuote.get(s.id) ?? null;
    return {
      ...s,
      retrieved_at: s.retrieved_at ?? LEDGER_RETRIEVED_AT,
      retrieved_basis: s.retrieved_basis ?? ('source-ledger' as const),
      quote,
      quote_hash: quote ? (s.quote_hash ?? quoteHash(quote)) : null,
    };
  });
  return { ...g, sources, events };
}

if (process.argv[1] && /migrate-sources/.test(process.argv[1])) {
  const file = resolve(process.cwd(), 'data/groups/daewoo.json');
  const g = JSON.parse(readFileSync(file, 'utf8')) as RawLineageGroup;
  const out = migrate(g);
  writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  console.log(`migrated ${out.events.length} events, ${out.sources.length} sources`);
}
