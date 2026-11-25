/**
 * 터미널 조회용 데이터 형식. 공개 데이터(data/groups/daewoo.json)와
 * 저장소 밖 비공개 데이터(<ATLAS_PRIVATE_DIR>/data/*.json)가 같은 형식으로 들어온다.
 *
 * 규칙(steering: journalism-grounding):
 * - 모든 사건은 sources[] 1개 이상, verified 필드를 갖는다. false는 화면에 `미확인`.
 * - verified: true = "출처 열람 확인". 내용 검수와 다르다(화면 표기 `열람 확인·검수 전`).
 * - quote는 200자 이내 발췌. quote_hash = sha256(NFC(quote)). 발췌가 없으면 둘 다 null.
 * - 원문 해시(source_hash)는 원문 재수집 승인 전까지 null(`수집 승인 대기`).
 * - 타 매체 기사(통신사 전재 포함)는 발췌 없이 우리 문장(wireSummary)만 둔다(2026-11-23 08:55 결정).
 */
import type { Localized } from '@/lib/types';

// ---- 부국장님 브랜치(handoff/seunghow-1124, spec 05 2묶음)에서 들여온 형식. 2026-11-25 병합.
/** What data/verification/sources.json says about one source. `none` = no record yet. */
export type EvidenceStatus = 'matched' | 'unmatched' | 'none';

/**
 * One entry of data/verification/sources.json.
 * `scripts/verify-sources.ts` writes `{ schemaVersion, checkedAt, rule, records }`; each record has
 * these two fields plus counts, title and date checks and the copy's body hash (2026-11-25).
 */
export interface VerificationRecord {
  id: string;
  /** "일치" = the excerpt was found verbatim; any other value is not a match. */
  excerptCheck: string;
}

/** One citation of an event, as stored in the group file (derived view, `citationsOf`). */
export interface CitationView {
  doc_id: string;
  url: string;
  /** Null for a wire story, another outlet's article, or a citation without an excerpt. */
  excerpt: string | null;
  /** Our own sentence; set instead of an excerpt for a wire story or another outlet. */
  wireSummary: Localized | null;
  status: EvidenceStatus;
}

export interface SourceRef {
  doc_id: string;
  url: string | null;
  retrieved_at: string | null;
  quote: string | null;
  quote_hash: string | null;
}

export type AccessState = 'opened' | 'not_opened' | 'no_url';

export interface SourceDoc {
  doc_id: string;
  title: string;
  publisher: string;
  byline: string | null;
  /** 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD' */
  published_at: string;
  url: string | null;
  lang: 'ko' | 'en';
  retrieved_at: string | null;
  /** 열람일 근거: 출처 대장(인계 세션) / 열람 확인 기록 / SEC에서 받아 발췌 대조 / 없음 */
  retrieved_basis: 'source-ledger' | 'open-check' | 'sec-fetch' | 'none';
  access: AccessState;
  /** 열지 못했을 때의 짧은 사유 */
  access_note: string | null;
  quote: string | null;
  quote_hash: string | null;
  quote_rejected?: 'over_200';
  source_hash: string | null;
  verified: boolean;
  kind?: string | null;
}

/** 사람 검수 기록(비공개 폴더 reviews.json). 만든 사람이 아닌 팀원이 남긴다. */
export type Verdict = 'approve' | 'fix' | 'reject';
export interface Review {
  event_id: string;
  verdict: Verdict;
  reviewer: string;
  reviewed_at: string;
  note: string | null;
}

export interface ArchiveEvent {
  id: string;
  date: string;
  date_kind: string | null;
  type: string;
  title: { ko: string; en?: string | null };
  /** 공개 회사 ID(daewoo.json affiliates) 또는 명단 행 ID */
  company_ids: string[];
  sources: SourceRef[];
  verified: boolean;
  same_as: string[];
  origin: 'public' | 'private';
  /** 가장 최근 검수(있을 때만). 화면에 검수 완료·수정 필요·기각으로 보인다. */
  review?: { verdict: Verdict; reviewed_at: string };
}

export interface RosterRow {
  /** 명단 안의 순번(1부터) */
  order: number;
  id: string;
  name_ko: string;
  name_en: string | null;
  affiliate_id: string | null;
  industry: string | null;
  dissolution: string | null;
  membership_sources: string[];
  /** 명단 근거 출처 중 하나 이상을 열어 확인함 */
  verified: boolean;
  status_2026: string | null;
  current_group_ko: string | null;
  status_sources: string[];
}

export interface Roster {
  basis: {
    authority_ko: string;
    authority_en: string;
    designated: string;
    posted: string;
    count: number;
    doc_ids: string[];
    /** 순번이 무엇의 순서인지 */
    order_note_ko: string;
    order_note_en: string;
  };
  note41: { doc_ids: string[]; gap_id: string; text_ko: string; text_en: string };
  rows: RosterRow[];
}

export interface ImportReport {
  generated_at: string;
  modules: string[];
  excluded_modules: string[];
  events_total: number;
  events_verified: number;
  events_unverified: number;
  events_unverified_ids: string[];
  events_excluded_low: number;
  reviewed: number;
  sources_total: number;
  sources_with_quote: number;
  quotes_rejected_over_200: number;
  roster_rows: number;
  roster_verified: number;
  target: { total: number; verified: number; unverified: number };
}

/** 비공개 폴더의 JSON 네 개를 합친 것. */
export interface PrivateArchive {
  roster: Roster;
  events: ArchiveEvent[];
  sources: SourceDoc[];
  report: ImportReport;
  /** 사람 검수 기록. 없으면 빈 배열 */
  reviews?: Review[];
}
