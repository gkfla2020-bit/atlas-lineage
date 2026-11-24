/**
 * 터미널 조회용 데이터 형식. 공개 데이터(data/groups/daewoo.json)만 다룬다.
 *
 * Adapted in this repository (spec 05, task 2.2): only the public types stay; the private
 * archive, roster and review types and the importer report are removed.
 *
 * 규칙(steering: journalism-grounding):
 * - 모든 사건은 sources[] 1개 이상, verified 필드를 갖는다. false는 화면에 `미확인`.
 * - verified: true = "출처 열람 확인". 내용 검수와 다르다(화면 표기 `열람 확인·검수 전`).
 * - quote는 200자 이내 발췌. quote_hash = sha256(NFC(quote)). 발췌가 없으면 둘 다 null.
 * - 원문 해시(source_hash)는 원문 재수집 승인 전까지 null(`수집 승인 대기`).
 */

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

export interface ArchiveEvent {
  id: string;
  date: string;
  date_kind: string | null;
  type: string;
  title: { ko: string; en?: string | null };
  /** 공개 회사 ID(daewoo.json affiliates) */
  company_ids: string[];
  sources: SourceRef[];
  verified: boolean;
  same_as: string[];
  origin: 'public';
}
