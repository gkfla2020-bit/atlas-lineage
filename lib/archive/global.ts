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
  /** 옮겨 간 사업 이름(매각 상대가 공시에 없을 때 등). 인용한 공시에 이름이 있는 것만 */
  subject?: string;
}

/** 공시에 적힌 직원 수. text는 발췌 그대로('27,055', '2.1 million'), n은 그 숫자. */
export interface GlobalHeadcount {
  /** fy1998 = 1998 기준 연차보고서, latest = 최근 연차보고서, last_annual = Chapter 11 전 마지막 연차보고서 */
  kind: 'fy1998' | 'latest' | 'last_annual';
  as_of: string;
  n: number;
  text: string;
  approx: boolean;
  /** 집계 범위(정규직·상근 환산·사업 그룹 등) */
  note?: Localized;
  doc_id: string;
}

/** 공시에 적힌 매출. text·unit·term은 발췌 그대로, amount는 달러 금액(text × unit). */
export interface GlobalRevenue {
  kind: 'fy1998' | 'latest' | 'last_annual';
  /** 회계연도 끝 */
  as_of: string;
  amount: number;
  text: string;
  /** '' = 공시가 숫자를 끝까지 적음 */
  unit: '' | 'thousand' | 'million' | 'billion';
  /** 공시 용어 그대로(Net sales, Revenues, Operating Revenues ...). 회사끼리 뜻이 조금씩 달라 묶지 않는다 */
  term: string;
  approx: boolean;
  note?: Localized;
  doc_id: string;
}

export interface GlobalProfile {
  employees: GlobalHeadcount[];
  revenue?: GlobalRevenue[];
  /** 공시에서 찾지 못한 항목(사람이 읽는 말). field = 어느 줄의 빈칸인지 */
  gaps?: (Localized & { field: 'employees' | 'revenue' })[];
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
  /** English text of `gaps`, same order (the Korean line is shown when an entry is missing). */
  gaps_en?: string[];
  notes: string[];
  /** 회사 정보(직원 수 등). 값마다 인용한 공시가 있다 */
  profile?: GlobalProfile;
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

/** One gap of a U.S. company, in both languages. */
export const usGap = (c: Pick<GlobalCompany, 'gaps' | 'gaps_en'>, i: number): Localized => ({ ko: c.gaps[i]!, en: c.gaps_en?.[i] ?? c.gaps[i]! });
