/**
 * 해외(미국) 비교 코퍼스: SEC EDGAR 1차 공시로 확인한 10개사(2026-11-23 승인).
 * - 1998 기준 = FY1998 연차보고서(Walmart는 1999-01-31 결산, Blockbuster는 모회사 Viacom의 FY1998).
 * - 결과(fate) = 1998년 법인에 일어난 일. 사업을 넘겨받은 회사는 사건(layer: business)으로 따로 둔다.
 * - 손바뀜 = 인용한 공시가 지배권 이동을 밝힌 사건만 센다(owner_change).
 * - 발췌는 모두 공시 원문과 대조했다(tools/collect-sec.ts seal). 공시 전문은 저장하지 않는다.
 */
import raw from '@/data/global/us-corpus.json';
import type { Localized } from '@/lib/types';
import type { ArchiveEvent, SourceDoc } from './archive-types';
import type { Fate, Layer } from './summary';

export type Cohort = 'thrived' | 'failed';

export interface GlobalEvent extends ArchiveEvent {
  layer: Layer;
  owner_change: boolean;
  note?: string;
  /** 상대 회사(인수·합병·매각 상대). 인용한 공시에 이름이 있는 것만 */
  counterparty?: string;
}

export interface GlobalSource extends SourceDoc {
  cik: string;
  accession: string;
  document: string | null;
  form: string;
  filed: string;
  /** 공시가 다루는 기간의 끝(결산일) 또는 사건일 */
  period: string;
}

export interface GlobalCompany {
  id: string;
  name: string;
  ticker: string | null;
  cik: string;
  aka: string[];
  cohort: Cohort;
  fate: Fate;
  current_name: string | null;
  owner_changes: number;
  first_year: number;
  last_change_year: number;
  events: GlobalEvent[];
  /** 근거가 없어 비워 둔 항목(사람이 읽는 말) */
  gaps: string[];
  notes: string[];
}

export interface GlobalCorpus {
  schemaVersion: 1;
  country: 'US';
  status: 'pending-approval' | 'partial' | 'collected';
  status_note: Localized;
  target: { thrived: number; failed: number };
  rules?: Record<string, string>;
  companies: GlobalCompany[];
  sources: GlobalSource[];
}

export const usCorpus = raw as unknown as GlobalCorpus;
