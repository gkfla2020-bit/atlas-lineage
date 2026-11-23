/**
 * 해외(미국) 비교 코퍼스. 1차 공시(SEC EDGAR 등)로 확인한 계보만 싣는다.
 * 회사 행이 없으면 화면은 '수집 승인 대기'를 보인다. 값을 짐작해 채우지 않는다.
 */
import raw from '@/data/global/us-corpus.json';
import type { Localized } from '@/lib/types';
import type { ArchiveEvent, SourceDoc } from './archive-types';
import type { Fate } from './summary';

export type Cohort = 'thrived' | 'failed';

export interface GlobalCompany {
  id: string;
  name: string;
  /** SEC Central Index Key. 없으면 null */
  cik: string | null;
  cohort: Cohort;
  /** 2026년 지금 상태. 근거가 없으면 'unknown' */
  fate: Fate;
  current_name: string | null;
  /** 지배 주체가 바뀐 횟수(기록된 것만) */
  owner_changes: number | null;
  first_year: number | null;
  last_change_year: number | null;
  events: ArchiveEvent[];
  /** 근거가 없어 비워 둔 항목(사람이 읽는 말) */
  gaps: string[];
}

export interface GlobalCorpus {
  schemaVersion: 1;
  country: 'US';
  status: 'pending-approval' | 'partial' | 'collected';
  status_note: Localized;
  target: { thrived: number; failed: number };
  companies: GlobalCompany[];
  sources: SourceDoc[];
}

export const usCorpus = raw as unknown as GlobalCorpus;
