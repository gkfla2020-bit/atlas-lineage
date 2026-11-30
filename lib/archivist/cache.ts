/**
 * Pre-computed answers for the representative questions (spec 03, Requirement 5). Pure: the archive hash is
 * computed by the caller (backend/api/archive-hash.ts), so this file stays free of Node imports.
 * A cache whose archiveHash differs from the current archive is ignored (Requirement 5.2).
 */
import type { Lang } from '@/lib/types';
import type { ArchivistAnswer } from './compose';

export interface CacheEntry {
  lang: Lang;
  question: string;
  /** llm = worded by the model and accepted by the citation guard when the cache was built; compiler = rule-based. */
  wording: 'llm' | 'compiler';
  answer: ArchivistAnswer;
}

export interface CacheFile {
  archiveHash: string;
  generatedAt: string;
  entries: CacheEntry[];
}

/** NFKC, lower case, punctuation and symbols dropped, spaces collapsed. */
export function normalizeQuestion(q: string): string {
  return q.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export const cacheKey = (lang: Lang, question: string) => `${lang}|${normalizeQuestion(question)}`;

/** Builds a lookup that returns null for every question when the cache was built from a different archive. */
export function makeCacheLookup(file: CacheFile, currentArchiveHash: string): (lang: Lang, question: string) => ArchivistAnswer | null {
  if (file.archiveHash !== currentArchiveHash) return () => null;
  const map = new Map(file.entries.map((e) => [cacheKey(e.lang, e.question), e.answer]));
  return (lang, question) => map.get(cacheKey(lang, question)) ?? null;
}
