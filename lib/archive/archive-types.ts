/**
 * 터미널 조회용 데이터 형식. 공개 데이터(data/groups/daewoo.json)만 다룬다.
 *
 * Adapted in this repository (spec 05, task 2.2 and 2.4): only the public types stay; the
 * private archive, roster and review types and the importer report are removed.
 *
 * Rules (steering: journalism-grounding):
 * - An event's citations are derived at load from `sourceArticle` and `additionalSources`
 *   (see `citationsOf` in load.ts); no `sources[]` or `verified` field is stored.
 * - A source counts as verified only when its record in data/verification/sources.json says
 *   the excerpt matched ("일치"). A page that merely opened is not verification.
 * - A wire story or another outlet's citation carries no excerpt, only our own sentence.
 */
import type { Localized } from '@/lib/types';

/** What data/verification/sources.json says about one source. `none` = no record yet. */
export type EvidenceStatus = 'matched' | 'unmatched' | 'none';

/**
 * One entry of data/verification/sources.json.
 * shortcut: the shape is assumed (id plus the excerpt-check result) until `verify:sources`
 * (spec 02 task 2.4) writes the first real file; fix it there if it differs.
 */
export interface VerificationRecord {
  id: string;
  /** "일치" = the excerpt was found verbatim; any other value is not a match. */
  excerptCheck: string;
}

/** One citation of an event, as the terminal and the inspector read it. */
export interface CitationView {
  doc_id: string;
  url: string;
  /** Null for a wire story, another outlet's article, or a citation without an excerpt. */
  excerpt: string | null;
  /** Our own sentence; set instead of an excerpt for a wire story or another outlet. */
  wireSummary: Localized | null;
  status: EvidenceStatus;
}

export interface SourceDoc {
  doc_id: string;
  title: string;
  publisher: string;
  byline: string | null;
  /** 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD' */
  published_at: string;
  url: string | null;
  lang: 'ko' | 'en';
  /** 'wire' for a wire story carried by Seoul Economic Daily. */
  kind?: string | null;
}

export interface ArchiveEvent {
  id: string;
  date: string;
  type: string;
  title: { ko: string; en?: string | null };
  /** 공개 회사 ID(daewoo.json affiliates) */
  company_ids: string[];
  /** Derived view: `sourceArticle` followed by `additionalSources`. */
  sources: CitationView[];
}
