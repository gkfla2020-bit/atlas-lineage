/**
 * 1998 타임머신 TUI의 자료 모형.
 *
 * 6개 시점(1998 · 1999 · 2000 · 2005 · 2023 · 2026)마다 대우의 분열 구조를 가지(branch)로
 * 두고, 가지마다 세 겹 이야기([1] 사건/현황 · [2] 숨은 돈·지분·행위자 · [3] 2026 파장 & GAP)를
 * 붙인다. 화면에 나가는 사실은 모두 data/groups/daewoo.json에서 확인된 것만 쓴다
 * (steering: journalism-grounding.md).
 *
 * - 사건 날짜·제목·요약은 데이터의 events에서 그대로 읽는다(autoFacts).
 * - [2][3]의 수치와 행위자는 각 항목에 출처 문서 ID를 붙인다(fact.sources). 테스트가
 *   모든 ID가 아카이브에 있는지, 모든 가지에 근거가 있는지 확인한다.
 */

import type { Lang, Localized } from '@/lib/types';
import { affiliateById, daewoo, eventById } from '@/lib/archive/load';

export type TmYear = 1998 | 1999 | 2000 | 2005 | 2023 | 2026;

/** 6단계 시점. 연도 바의 순서와 같다. */
export const TM_YEARS: readonly TmYear[] = [1998, 1999, 2000, 2005, 2023, 2026];

/** 출처가 붙은 한 줄 사실. `text`는 데이터에서 확인한 내용만 적는다. */
export interface TmFact {
  text: Localized;
  /** 이 사실을 뒷받침하는 서울경제 기사 ID(데이터의 sources). */
  sources: string[];
}

export interface TmBranch {
  /** 안정적인 선택 키. 6개 시점에서 같은 회사는 같은 키를 쓴다. */
  key: string;
  /** 0 = 큰 줄기, 1 = 갈래, 2 = 다시 갈래 */
  depth: number;
  /**
   * 줄의 성격.
   * - group: 그룹·사건의 큰 줄기
   * - company: 회사
   * - event: 그 시점에 일어난 일(분할·청산·판결)
   * - gap: 확인되지 않은 구간([GAP] 점선 노드)
   */
  kind: 'group' | 'company' | 'event' | 'gap';
  /** 시대별 표기. then = 1998~2000년 당시 표기, now = 2023~2026년 표기. */
  labels: { then: string; now: string; mid?: string };
  affiliateId?: string;
  eventIds: string[];
  gapIds?: string[];
  /** [1] 사건/현황: 그 시점의 한 줄 상태. */
  status: Localized;
  /** [2] 숨은 돈·지분·행위자 */
  money: TmFact[];
  /** [3] 2026 파장 & GAP 사유 */
  after: TmFact[];
  /** 하단 1차 사료 박스에 먼저 띄우는 기사 ID. */
  leadSource: string;
}

export interface TmFrame {
  year: TmYear;
  /** 연도 바 오른쪽의 생존 카운터. */
  counter: Localized;
  /** 시계 아래 한 줄 설명. */
  note: Localized;
  branches: TmBranch[];
}

const F = (source: string | string[], koText: string, enText: string): TmFact => ({
  text: { ko: koText, en: enText },
  sources: Array.isArray(source) ? source : [source],
});

/** 1998 · 1999 · 2000 · 2005 · 2023 · 2026의 분열 구조. */
export const TM_FRAMES: readonly TmFrame[] = [
  {
    year: 1998,
    counter: { ko: '37 계열사', en: '37 affiliates' },
    note: {
      ko: '공정위 1998-04-15 지정 기준 · 해외법인 396개(1998-12 구조조정 계획 보도)',
      en: 'KFTC designation of 1998-04-15 · 396 overseas units (Dec 1998 restructuring report)',
    },
    branches: [
      {
        key: 'daewoo-heavy',
        depth: 0,
        kind: 'company',
        labels: { then: '대우중공업㈜', now: '한화오션 · 현대두산 · KAI' },
        affiliateId: 'daewoo-heavy',
        eventIds: ['evt-1999-08-26-workout'],
        status: {
          ko: '조선·기계·항공. 워크아웃 12개사 중 하나.',
          en: 'Shipbuilding, machinery, aviation. One of the 12 workout companies.',
        },
        money: [
          F('sed-10095095', '채권단 69개 기관이 4조원 신규지원을 의결(1999-07-19).', 'Sixty-nine creditors approved 4 trillion won in new support (1999-07-19).'),
        ],
        after: [
          F(
            ['sed-10144107', 'sed-13680252', 'sed-10435004', 'en-2026-08-20-kai-ownership'],
            '2000-06-27 분할 승인으로 조선·기계·항공 세 갈래.',
            'The 2000-06-27 split produced three lines: shipbuilding, machinery and aviation.',
          ),
        ],
        leadSource: 'sed-10099961',
      },
      {
        key: 'heavy-ship',
        depth: 1,
        kind: 'company',
        labels: { then: '조선해양부문', now: '한화오션', mid: '대우조선해양' },
        affiliateId: 'daewoo-shipbuilding',
        eventIds: ['evt-1999-kdb-dsme'],
        money: [
          F('en-2026-10-05-kdb-stakes', '산업은행이 1999년 해체 과정의 금융지원으로 지분을 확보.', 'KDB obtained its stake through financial support during the 1999 breakup.'),
        ],
        after: [
          F('sed-13680252', '2023-05-23 한화오션으로 사명 변경.', 'Renamed Hanwha Ocean on 2023-05-23.'),
        ],
        status: { ko: '옥포조선소에서 출발한 조선 부문.', en: 'The shipbuilding arm that began at the Okpo yard.' },
        leadSource: 'sed-12500837',
      },
      {
        key: 'heavy-mach',
        depth: 1,
        kind: 'company',
        labels: { then: '종합기계부문', now: '현대두산인프라코어' },
        affiliateId: 'daewoo-machinery',
        eventIds: ['evt-2005-04-29-doosan-infracore'],
        money: [
          F('sed-10435004', '두산중공업이 인수하고 2005-04-29 두산인프라코어로 사명 변경.', 'Acquired by Doosan Heavy; renamed Doosan Infracore on 2005-04-29.'),
        ],
        after: [
          F('sed-13224617', '2021년 현대중공업이 인수해 현대두산인프라코어로.', 'Hyundai Heavy Industries acquired it in 2021; renamed Hyundai Doosan Infracore.'),
        ],
        status: { ko: '건설기계·기계 부문.', en: 'Construction equipment and machinery.' },
        leadSource: 'sed-10435004',
      },
      {
        key: 'heavy-air',
        depth: 1,
        kind: 'company',
        labels: { then: '항공부문', now: '한국항공우주산업(KAI)', mid: '한국항공우주산업(KAI)' },
        affiliateId: 'daewoo-heavy-aerospace',
        eventIds: ['evt-1999-10-01-kai'],
        money: [
          F('sed-10097943', '3사가 동등 지분으로 총 2,892억원을 출자(1999).', 'The three companies contributed 289.2 billion won in equal shares (1999).'),
        ],
        after: [
          F('en-2026-08-20-kai-ownership', '정부 주도 빅딜로 출범. 2026년 한화 15.89%·수은 26.41%.', 'Created by a state-led big deal. In 2026 Hanwha holds 15.89%, Eximbank 26.41%.'),
        ],
        status: { ko: '1999-10-01 삼성·대우·현대 항공부문 통합.', en: 'Merged with Samsung and Hyundai aviation on 1999-10-01.' },
        leadSource: 'sed-10097943',
      },
      {
        key: 'daewoo-corp',
        depth: 0,
        kind: 'company',
        labels: { then: '㈜대우', now: '포스코인터내셔널 · 대우건설' },
        affiliateId: 'daewoo-corp',
        eventIds: ['evt-1999-08-26-workout', 'evt-2000-12-27-corp-split'],
        money: [
          F('sed-10084258', '㈜대우 스스로 2,630억원 재무구조 개선(1999-05-03).', 'Daewoo Corp. carried out 263 billion won of its own restructuring (1999-05-03).'),
        ],
        after: [
          F('sed-10827577', '무역은 포스코인터내셔널로, 건설은 대우건설로 갈라짐.', 'Trade became POSCO International; construction became Daewoo E&C.'),
        ],
        status: { ko: '무역·건설. 대우그룹의 모체.', en: 'Trading and construction; the group’s original company.' },
        leadSource: 'sed-10162736',
      },
      {
        key: 'corp-intl',
        depth: 1,
        kind: 'company',
        labels: { then: '무역부문', now: '포스코인터내셔널' },
        affiliateId: 'daewoo-international',
        eventIds: ['evt-2010-11-01-posco-affiliate'],
        money: [
          F('sed-10811876', '포스코가 지분 68%를 3조3,700억원에 인수(2010).', 'POSCO bought a 68% stake for 3.37 trillion won (2010).'),
        ],
        after: [
          F('sed-13005053', '2019-04 포스코인터내셔널로 사명 변경.', 'Renamed POSCO International in April 2019.'),
        ],
        status: { ko: '2000-12-27 ㈜대우에서 분할.', en: 'Split out of Daewoo Corp. on 2000-12-27.' },
        leadSource: 'sed-10811876',
      },
      {
        key: 'corp-enc',
        depth: 1,
        kind: 'company',
        labels: { then: '건설부문', now: '대우건설(중흥그룹)' },
        affiliateId: 'daewoo-enc',
        eventIds: ['evt-2021-jungheung'],
        money: [
          F('sed-10806440', '산업은행이 3조원 이상을 조성해 단독 인수(2010).', 'KDB raised over 3 trillion won to buy it alone (2010).'),
        ],
        after: [
          F('en-2026-08-06-daewoo-enc-ceo', '2021년 중흥그룹 인수 이후에도 대우건설 이름 유지.', 'Still named Daewoo E&C after Jungheung Group bought it in 2021.'),
        ],
        status: { ko: '㈜대우 건설부문. 2000년 분할 준비.', en: 'Daewoo Corp.’s construction division, preparing to split in 2000.' },
        leadSource: 'sed-10148886',
      },
      {
        key: 'daewoo-motor',
        depth: 0,
        kind: 'company',
        labels: { then: '대우자동차', now: '한국지엠' },
        affiliateId: 'daewoo-motor',
        eventIds: ['evt-1998-02-gm-mou', 'evt-2000-11-motor-default'],
        money: [
          F('sed-10097618', '1998-02 GM과 전략적 제휴 양해각서. 인연은 1978년 새한자동차 인수.', 'A 1998-02 strategic alliance MOU with GM; the relationship began with the 1978 Saehan purchase.'),
        ],
        after: [
          F('sed-10256784', '2002-04-30 12억 달러에 GM에 매각.', 'Sold to GM for 1.2 billion dollars on 2002-04-30.'),
        ],
        status: { ko: '워크아웃 12개사. 2000-11 최종 부도.', en: 'One of the 12 workout companies; final default in Nov 2000.' },
        leadSource: 'sed-10097618',
      },
      {
        key: 'daewoo-electronics',
        depth: 0,
        kind: 'company',
        labels: { then: '대우전자', now: '위니아대우' },
        affiliateId: 'daewoo-electronics',
        eventIds: ['evt-2002-electronics-split'],
        money: [
          F('en-2026-09-30-dayyani', '2010년 다야니 가문이 대우일렉트로닉스 인수를 추진.', 'In 2010 the Dayyani family pursued an acquisition of Daewoo Electronics.'),
        ],
        after: [
          F('sed-12499840', '2019-12 위니아대우. 이후 상태는 미확인.', 'Winia Daewoo in Dec 2019; later status unverified.'),
        ],
        status: { ko: '워크아웃 12개사. 가전.', en: 'One of the 12 workout companies; home appliances.' },
        leadSource: 'en-2026-09-30-dayyani',
      },
      {
        key: 'ssangyong-motor',
        depth: 0,
        kind: 'company',
        labels: { then: '쌍용자동차', now: 'KG 모빌리티' },
        affiliateId: 'ssangyong-motor',
        eventIds: ['evt-1998-ssangyong'],
        money: [
          F('sed-10444915', '1998년 쌍용차를 인수해 자동차 부문 확대를 꾀했다.', 'Acquired Ssangyong in 1998 to expand its vehicle business.'),
        ],
        after: [
          F('sed-13624008', '2023-03-22 KG 모빌리티로 사명 변경.', 'Renamed KG Mobility on 2023-03-22.'),
        ],
        status: { ko: '1998년 대우가 인수한 자동차 회사.', en: 'Bought by Daewoo in 1998.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'daewoo-securities',
        depth: 0,
        kind: 'company',
        labels: { then: '대우증권', now: '미래에셋증권' },
        affiliateId: 'daewoo-securities',
        eventIds: ['evt-2005-06-13-kdb-securities'],
        money: [
          F('sed-10099961', '워크아웃 12개사에서 제외. 채권단이 인수해 제3자에 매각.', 'Left out of the 12; creditors took it over to sell to a third party.'),
        ],
        after: [
          F('sed-13005053', '2021-03 미래에셋증권으로 사명 변경.', 'Renamed Mirae Asset Securities in March 2021.'),
        ],
        status: { ko: '증권. 워크아웃 대상에서는 빠졌다.', en: 'Securities; excluded from the workout list.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'diners-club-korea',
        depth: 0,
        kind: 'company',
        labels: { then: '다이너스클럽 코리아', now: '현대카드' },
        affiliateId: 'diners-club-korea',
        eventIds: ['evt-1999-08-26-workout'],
        money: [
          F('en-2026-11-18-hyundai-card', '2026년 현대차그룹이 현대카드 78.04% 보유.', 'In 2026 Hyundai Motor Group holds 78.04% of Hyundai Card.'),
        ],
        after: [
          F('gap-trans-diners-hyundai', '인수 시점은 2005-06-13 상태만 확인 — GAP.', 'Only the 2005-06-13 status is verified; the purchase date is a GAP.'),
        ],
        status: { ko: '대우 금융 부문의 카드사.', en: 'The group’s card company.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'gap-1998-plan',
        depth: 0,
        kind: 'gap',
        labels: { then: '1998-12 구조조정 계획', now: '1998-12 구조조정 계획' },
        eventIds: [],
        gapIds: ['gap-event-not-entered'],
        money: [],
        after: [
          F(['sed-10097618', 'sed-10444915'], '1998-12-08 구조조정 계획 — 아직 사건으로 넣지 않았다. (gap-event-not-entered)', 'The 1998-12-08 restructuring plan is verified but not yet entered as an event. (gap-event-not-entered)'),
        ],
        status: { ko: '확인했으나 아직 이벤트로 넣지 않은 분기점.', en: 'Verified, but not yet entered as an event.' },
        leadSource: 'sed-12499840',
      },
    ],
  },
  {
    year: 1999,
    counter: { ko: '워크아웃 12', en: '12 workout' },
    note: {
      ko: '1999-08-26 채권금융기관 100개 · 채권행사 3개월 유예',
      en: '1999-08-26 · 100 creditor institutions · three-month debt freeze',
    },
    branches: [
      {
        key: 'daewoo-corp',
        depth: 0,
        kind: 'company',
        labels: { then: '㈜대우', now: '포스코인터내셔널 · 대우건설' },
        affiliateId: 'daewoo-corp',
        eventIds: ['evt-1999-08-26-workout'],
        money: [F('sed-10084258', '스스로 2,630억원 재무구조 개선(1999-05-03).', '263 billion won of self-rescue (1999-05-03).')],
        after: [F('sed-10162736', '2000-12-27 무역·건설·잔존 세 회사로 분할.', 'Split into trade, construction and a rump on 2000-12-27.')],
        status: { ko: '워크아웃 12개사. 무역·건설.', en: 'One of the 12. Trading and construction.' },
        leadSource: 'sed-10084258',
      },
      {
        key: 'daewoo-heavy',
        depth: 0,
        kind: 'company',
        labels: { then: '대우중공업㈜', now: '한화오션 · 현대두산 · KAI' },
        affiliateId: 'daewoo-heavy',
        eventIds: ['evt-1999-08-26-workout', 'evt-1999-09-06-bank-management'],
        money: [F('sed-10095095', '채권단 4조원 신규지원(1999-07-19), 김 회장 사재 담보.', '4 trillion won of new support (1999-07-19), secured partly by the chairman’s personal assets.')],
        after: [F('sed-10144107', '2000-06-27 분할 승인, 8월 새 법인 출범.', 'Split approved on 2000-06-27; new companies launched in August.')],
        status: { ko: '워크아웃 12개사 → 09-06 은행관리.', en: 'One of the 12, then bank management from 1999-09-06.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'daewoo-motor',
        depth: 0,
        kind: 'company',
        labels: { then: '대우자동차', now: '한국지엠' },
        affiliateId: 'daewoo-motor',
        eventIds: ['evt-1999-08-26-workout'],
        money: [F('sed-10097618', '1999-08 GM과의 26년 관계를 정리하는 기사.', 'A 1999-08 article on the 26-year relationship with GM.')],
        after: [F('sed-10157013', '2000-11 최종 부도, 은행권 5,000억원대 추가 손실.', 'Final default in Nov 2000; over 500 billion won of extra bank losses.')],
        status: { ko: '워크아웃 12개사. 1999년엔 은행관리에서 제외.', en: 'One of the 12; kept out of bank management in 1999.' },
        leadSource: 'sed-10097618',
      },
      {
        key: 'daewoo-electronics',
        depth: 0,
        kind: 'company',
        labels: { then: '대우전자', now: '위니아대우' },
        affiliateId: 'daewoo-electronics',
        eventIds: ['evt-1999-08-26-workout', 'evt-1999-09-06-bank-management'],
        money: [F('sed-10099961', '채권행사 3개월 유예 대상 12개사에 포함.', 'Included in the 12 whose debt claims were frozen for three months.')],
        after: [F('sed-12499840', '2019-12 위니아대우. 이후 미확인.', 'Winia Daewoo in Dec 2019; later status unverified.')],
        status: { ko: '워크아웃 12개사 → 은행관리.', en: 'One of the 12, then bank management.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'ssangyong-motor',
        depth: 0,
        kind: 'company',
        labels: { then: '쌍용자동차', now: 'KG 모빌리티' },
        affiliateId: 'ssangyong-motor',
        eventIds: ['evt-1999-08-26-workout'],
        money: [F('sed-10444915', '워크아웃 12개사에 포함.', 'Included in the 12 workout companies.')],
        after: [F('sed-13624008', '2023 KG 모빌리티. 그사이 소유 변화는 GAP.', 'KG Mobility by 2023; ownership changes in between are a GAP.')],
        status: { ko: '워크아웃 12개사.', en: 'One of the 12.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'daewoo-telecom',
        depth: 0,
        kind: 'company',
        labels: { then: '대우통신', now: '대우통신' },
        affiliateId: 'daewoo-telecom',
        eventIds: ['evt-1999-08-26-workout', 'evt-2002-daewoo-telecom'],
        money: [F('sed-10099961', '워크아웃 12개사에 포함.', 'Included in the 12 workout companies.')],
        after: [F('gap-succ-daewoo-telecom', '2002년 사업부문 분할 매각까지만 기록 — 인수자 미확인.', 'Only the 2002 divisional sale is recorded; the buyer is unverified.')],
        status: { ko: '워크아웃 12개사. 통신장비.', en: 'One of the 12; telecom equipment.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'daewoo-motor-sales',
        depth: 0,
        kind: 'company',
        labels: { then: '대우자동차판매', now: '대우자동차판매' },
        affiliateId: 'daewoo-motor-sales',
        eventIds: ['evt-1999-08-26-workout', 'evt-2002-11-motor-sales-exit'],
        money: [F('sed-10099961', '워크아웃 12개사에 포함.', 'Included in the 12 workout companies.')],
        after: [F('gap-succ-daewoo-motor-sales', '2002-11 워크아웃 졸업까지만 기록.', 'Only the Nov 2002 workout exit is recorded.')],
        status: { ko: '워크아웃 12개사. 판매망.', en: 'One of the 12; the sales network.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'daewoo-capital',
        depth: 0,
        kind: 'company',
        labels: { then: '대우캐피탈', now: '대우캐피탈' },
        affiliateId: 'daewoo-capital',
        eventIds: ['evt-1999-08-26-workout'],
        money: [F('sed-10099961', '워크아웃 12개사에 포함.', 'Included in the 12 workout companies.')],
        after: [F('gap-succ-daewoo-capital', '1999년 이후 기사 미확인 — GAP.', 'No article after 1999 — a GAP.')],
        status: { ko: '워크아웃 12개사. 금융.', en: 'One of the 12; finance.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'diners-club-korea',
        depth: 0,
        kind: 'company',
        labels: { then: '다이너스클럽 코리아', now: '현대카드' },
        affiliateId: 'diners-club-korea',
        eventIds: ['evt-1999-08-26-workout'],
        money: [F('sed-10099961', '워크아웃 12개사에 포함.', 'Included in the 12 workout companies.')],
        after: [F('gap-trans-diners-hyundai', '현대카드 인수 시점 미확인 — GAP.', 'The Hyundai Card purchase date is unverified — a GAP.')],
        status: { ko: '워크아웃 12개사. 카드.', en: 'One of the 12; cards.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'kyungnam-enterprises',
        depth: 0,
        kind: 'company',
        labels: { then: '경남기업', now: '경남기업' },
        affiliateId: 'kyungnam-enterprises',
        eventIds: ['evt-1999-08-26-workout'],
        money: [F('sed-10099961', '워크아웃 12개사에 포함.', 'Included in the 12 workout companies.')],
        after: [F('gap-succ-kyungnam-enterprises', '1999년 이후 기사 미확인 — GAP.', 'No article after 1999 — a GAP.')],
        status: { ko: '워크아웃 12개사. 건설.', en: 'One of the 12; construction.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'daewoo-electronic-components',
        depth: 0,
        kind: 'company',
        labels: { then: '대우전자부품', now: '대우전자부품' },
        affiliateId: 'daewoo-electronic-components',
        eventIds: ['evt-1999-08-26-workout'],
        money: [F('sed-10099961', '워크아웃 12개사에 포함.', 'Included in the 12 workout companies.')],
        after: [F('gap-succ-daewoo-electronic-components', '1999년 이후 기사 미확인 — GAP.', 'No article after 1999 — a GAP.')],
        status: { ko: '워크아웃 12개사. 부품.', en: 'One of the 12; components.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'orion-electric',
        depth: 0,
        kind: 'company',
        labels: { then: '오리온전기', now: '오리온전기' },
        affiliateId: 'orion-electric',
        eventIds: ['evt-1999-08-26-workout', 'evt-2005-04-orion'],
        money: [F('sed-10099961', '워크아웃 12개사에 포함.', 'Included in the 12 workout companies.')],
        after: [F('gap-succ-orion-electric', '2005-04 매틀린 패터슨 인수까지만 확인.', 'Only the April 2005 MatlinPatterson purchase is verified.')],
        status: { ko: '워크아웃 12개사. 전자부품.', en: 'One of the 12; electronic parts.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'daewoo-securities',
        depth: 0,
        kind: 'event',
        labels: { then: '대우증권 — 대상 제외', now: '대우증권 — 대상 제외' },
        affiliateId: 'daewoo-securities',
        eventIds: ['evt-1999-08-26-workout'],
        money: [F('sed-10099961', '채권단이 인수해 제3자에 팔기로 해 12개사에서 빠졌다.', 'Creditors took it over to sell to a third party, so it was left out of the 12.')],
        after: [F('sed-13005053', '2021-03 미래에셋증권으로.', 'Became Mirae Asset Securities in March 2021.')],
        status: { ko: '증권. 12개사 명단에는 없다.', en: 'Securities; not on the list of 12.' },
        leadSource: 'sed-10099961',
      },
      {
        key: 'kai-1999',
        depth: 0,
        kind: 'event',
        labels: { then: '항공 3사 빅딜 → KAI', now: '한국항공우주산업(KAI)' },
        affiliateId: 'daewoo-heavy-aerospace',
        eventIds: ['evt-1999-10-01-kai'],
        money: [F('sed-10097943', '3사 동등 지분, 총 2,892억원 출자.', 'Equal stakes from three companies; 289.2 billion won in total.')],
        after: [F('en-2026-08-20-kai-ownership', '2026년 한화 15.89%·수은 26.41%.', 'In 2026 Hanwha 15.89%, Eximbank 26.41%.')],
        status: { ko: '1999-10-01 정부 주도 빅딜로 출범.', en: 'Launched 1999-10-01 by a state-led big deal.' },
        leadSource: 'sed-10104455',
      },
      {
        key: 'gap-1999-resignation',
        depth: 0,
        kind: 'gap',
        labels: { then: '1999-11 김 회장 사표 수리', now: '1999-11 김 회장 사표 수리' },
        eventIds: [],
        gapIds: ['gap-event-not-entered'],
        money: [],
        after: [F('sed-10444915', '1999-11 김 회장 사표 수리 — 연합뉴스 전재 기사에만 있다. (gap-event-not-entered)', 'Kim’s Nov 1999 resignation appears only in a Yonhap wire story. (gap-event-not-entered)')],
        status: { ko: '서울경제 자체 기사가 필요한 분기점.', en: 'A turning point that needs a Seoul Economic Daily original.' },
        leadSource: 'sed-10444915',
      },
    ],
  },
  {
    year: 2000,
    counter: { ko: '분할 5 · 해체', en: '5 splits · breakup' },
    note: { ko: '2000-04 그룹 해체 · 06-27 대우중공업 분할 · 12-27 ㈜대우 3분할', en: 'Apr breakup · Jun heavy split · Dec corp split' },
    branches: [
      {
        key: 'group-2000',
        depth: 0,
        kind: 'group',
        labels: { then: '대우그룹 해체 (2000-04)', now: '대우그룹 해체 (2000-04)' },
        eventIds: ['evt-2000-04-group-dissolved'],
        money: [F('en-2026-04-28-age-of-banks', '부채비율 200% 이하 요구 속 구조조정, 그 과정에서 대우가 무너졌다.', 'Restructuring required debt ratios under 200%, and Daewoo collapsed in it.')],
        after: [F('sed-12500036', '해체 20년 뒤 옛 대우 DNA를 가진 회사들.', 'Twenty years later, companies still carrying Daewoo DNA.')],
        status: { ko: '재계 서열 2위 그룹의 해체.', en: 'The breakup of Korea’s second-largest group.' },
        leadSource: 'sed-12500036',
      },
      {
        key: 'heavy-split-ship',
        depth: 1,
        kind: 'event',
        labels: { then: '대우조선공업 (분할)', now: '한화오션' },
        affiliateId: 'daewoo-shipbuilding',
        eventIds: ['evt-2000-06-27-heavy-split'],
        money: [F('sed-10144107', '2000-06-27 임시주총 승인, 8월 새 법인 출범.', 'Approved at an EGM on 2000-06-27; new companies launched in August.')],
        after: [F('sed-13680252', '2023-05-23 한화오션.', 'Hanwha Ocean on 2023-05-23.')],
        status: { ko: '조선해양부문이 분리.', en: 'The shipbuilding division split out.' },
        leadSource: 'sed-10144107',
      },
      {
        key: 'heavy-split-mach',
        depth: 1,
        kind: 'event',
        labels: { then: '대우종합기계 (분할)', now: '현대두산인프라코어' },
        affiliateId: 'daewoo-machinery',
        eventIds: ['evt-2000-06-27-heavy-split'],
        money: [F('sed-10139653', '소액주주 반발로 주총 효력정지 가처분 — 분할이 늦어졌다.', 'Minority shareholders won an injunction against the EGM, delaying the split.')],
        after: [F('sed-10435004', '2005-04-29 두산인프라코어.', 'Doosan Infracore on 2005-04-29.')],
        status: { ko: '종합기계부문이 분리.', en: 'The machinery division split out.' },
        leadSource: 'sed-10139653',
      },
      {
        key: 'corp-split-intl',
        depth: 1,
        kind: 'event',
        labels: { then: '㈜대우인터내셔널', now: '포스코인터내셔널' },
        affiliateId: 'daewoo-international',
        eventIds: ['evt-2000-12-27-corp-split'],
        money: [F('sed-10162736', '연합뉴스 전재로 12-27 분할을 전한다.', 'A Yonhap wire story reports the 2000-12-27 split.')],
        after: [F('sed-10827577', '2010 포스코 계열사로.', 'Became a POSCO affiliate in 2010.')],
        status: { ko: '㈜대우 무역부문.', en: 'Daewoo Corp.’s trading arm.' },
        leadSource: 'sed-10162736',
      },
      {
        key: 'corp-split-enc',
        depth: 1,
        kind: 'event',
        labels: { then: '㈜대우건설', now: '대우건설(중흥그룹)' },
        affiliateId: 'daewoo-enc',
        eventIds: ['evt-2000-08-11-enc-name', 'evt-2000-12-27-corp-split'],
        money: [F('sed-10148886', '2000-08-11 기사: 건설부문이 「대우건설㈜」로 새 출발 준비.', '2000-08-11: the construction division prepares to relaunch as Daewoo E&C.')],
        after: [F('sed-10806440', '2010 산업은행 단독 인수 3조원.', 'KDB’s 3 trillion won sole takeover in 2010.')],
        status: { ko: '㈜대우 건설부문.', en: 'Daewoo Corp.’s construction arm.' },
        leadSource: 'sed-10148886',
      },
      {
        key: 'corp-split-rump',
        depth: 1,
        kind: 'event',
        labels: { then: '잔존 ㈜대우', now: '잔존 ㈜대우 (청산)' },
        affiliateId: 'daewoo-corp',
        eventIds: ['evt-2000-12-27-corp-split', 'evt-2005-06-13-liquidation'],
        money: [F('sed-10444915', '2005-06-13까지 청산 절차.', 'In liquidation by 2005-06-13.')],
        after: [F('en-2026-09-06-daewoo-forfeiture', '법인은 사라지고 추징금만 남았다.', 'The company disappeared; only the unpaid penalty remained.')],
        status: { ko: '분할 뒤 남은 법인.', en: 'The company left after the split.' },
        leadSource: 'sed-10162736',
      },
      {
        key: 'daewoo-motor',
        depth: 0,
        kind: 'event',
        labels: { then: '대우자동차 최종부도', now: '한국지엠' },
        affiliateId: 'daewoo-motor',
        eventIds: ['evt-2000-11-motor-default'],
        money: [F('sed-10157013', '은행권 추가 손실 5,000억원 이상.', 'Over 500 billion won in additional bank losses.')],
        after: [F('sed-10256784', '2002-04-30 GM에 12억 달러로 매각.', 'Sold to GM for 1.2 billion dollars on 2002-04-30.')],
        status: { ko: '최종 부도 처리.', en: 'Declared in final default.' },
        leadSource: 'sed-10157013',
      },
      {
        key: 'ssangyong-motor',
        depth: 0,
        kind: 'event',
        labels: { then: '쌍용차 계열분리', now: 'KG 모빌리티' },
        affiliateId: 'ssangyong-motor',
        eventIds: ['evt-2000-04-ssangyong-separated'],
        money: [F('sed-10444915', '대우그룹 해체와 함께 계열에서 떨어져 나갔다.', 'It left the group as the group broke up.')],
        after: [F('gap-trans-ssangyong-2004-2022', '상하이차(2004)와 KG(2022) 사이는 GAP.', 'The years between SAIC (2004) and KG (2022) are a GAP.')],
        status: { ko: '계열 분리.', en: 'Separated from the group.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'gap-corp-split',
        depth: 0,
        kind: 'gap',
        labels: { then: '㈜대우 분할 자체 기사', now: '㈜대우 분할 자체 기사' },
        eventIds: [],
        gapIds: ['gap-cont-corp-split'],
        money: [],
        after: [F('sed-10162736', '분할일은 연합뉴스 전재 기사에만 있다. (gap-cont-corp-split)', 'The split date appears only in a Yonhap wire story. (gap-cont-corp-split)')],
        status: { ko: '2000-12 ㈜대우 분할 서울경제 자체 기사 미확인.', en: 'No Seoul Economic Daily original on the Dec 2000 split.' },
        leadSource: 'sed-10162736',
      },
    ],
  },
  {
    year: 2005,
    counter: { ko: '청산 2 · 추징 23조', en: '2 liquidations' },
    note: { ko: '2005-04 대법원 추징금 23조358억 · 06-13 잔존사 청산 중', en: 'Apr Supreme Court penalty · Jun rump companies in liquidation' },
    branches: [
      {
        key: 'daewoo-machinery',
        depth: 0,
        kind: 'company',
        labels: { then: '대우종합기계', now: '현대두산인프라코어', mid: '두산인프라코어' },
        affiliateId: 'daewoo-machinery',
        eventIds: ['evt-2005-04-29-doosan-infracore'],
        money: [F('sed-10435004', '2005-04-29 사명 변경, 같은 날 잔금 납입.', 'Renamed on 2005-04-29; the balance was paid the same day.')],
        after: [F('sed-12976991', '2021 현대중공업그룹 인수 본계약.', 'Hyundai Heavy Industries signed the 2021 takeover.')],
        status: { ko: '두산 계열로 넘어간 기계회사.', en: 'The machinery company that moved to Doosan.' },
        leadSource: 'sed-10435004',
      },
      {
        key: 'daewoo-securities',
        depth: 0,
        kind: 'company',
        labels: { then: '대우증권', now: '미래에셋증권', mid: '대우증권 (산은)' },
        affiliateId: 'daewoo-securities',
        eventIds: ['evt-2005-06-13-kdb-securities'],
        money: [F('sed-10444915', '2005-06-13 현재 최대주주는 산업은행.', 'As of 2005-06-13 the largest shareholder was KDB.')],
        after: [F('sed-11499665', '2016 미래에셋대우, 2021 미래에셋증권.', 'Mirae Asset Daewoo in 2016; Mirae Asset Securities in 2021.')],
        status: { ko: '산업은행이 최대주주.', en: 'KDB was the largest shareholder.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'diners-club-korea',
        depth: 0,
        kind: 'company',
        labels: { then: '다이너스클럽 코리아', now: '현대카드', mid: '현대카드' },
        affiliateId: 'diners-club-korea',
        eventIds: ['evt-2005-06-13-hyundai-card'],
        money: [F('sed-10444915', '2005-06-13까지 현대차에 인수돼 현대카드로.', 'Acquired by Hyundai Motor by 2005-06-13 and renamed Hyundai Card.')],
        after: [F('en-2026-11-18-hyundai-card', '2026 현대차그룹 78.04% 보유.', 'In 2026 Hyundai Motor Group holds 78.04%.')],
        status: { ko: '카드사가 현대차로.', en: 'The card company went to Hyundai Motor.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'heavy-rump',
        depth: 0,
        kind: 'event',
        labels: { then: '잔존 대우중공업 (청산)', now: '잔존 대우중공업 (청산)' },
        affiliateId: 'daewoo-heavy',
        eventIds: ['evt-2005-06-13-liquidation'],
        money: [F('sed-10444915', '2005-06-13 현재 청산 절차를 밟고 있었다.', 'It was in liquidation as of 2005-06-13.')],
        after: [F('sed-10444915', '분할 뒤 남은 법인은 청산으로 끝났다.', 'The company left after the split ended in liquidation.')],
        status: { ko: '분할 뒤 남은 법인.', en: 'The company left after the split.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'corp-rump',
        depth: 0,
        kind: 'event',
        labels: { then: '잔존 ㈜대우 (청산)', now: '잔존 ㈜대우 (청산)' },
        affiliateId: 'daewoo-corp',
        eventIds: ['evt-2005-06-13-liquidation'],
        money: [F('sed-10444915', '2005-06-13 현재 청산 절차.', 'In liquidation as of 2005-06-13.')],
        after: [F('sed-12500623', '추징금은 회수가 되지 않아 임원들이 부담.', 'The penalty went uncollected; former executives were liable.')],
        status: { ko: '청산 중인 모체.', en: 'The original company in liquidation.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'evt-2005-supreme',
        depth: 0,
        kind: 'event',
        labels: { then: '대법원 추징금 (2005-04)', now: '2026 독립몰수제' },
        eventIds: ['evt-2005-04-supreme-court'],
        money: [F('en-2026-09-06-daewoo-forfeiture', '강병호 전 사장 등 7명에게 23조358억원.', '23.0358 trillion won on seven people, including former president Kang Byung-ho.')],
        after: [F('en-2026-09-06-daewoo-forfeiture', '2026년까지 22조9,465억원이 걷히지 않았다.', 'By 2026, 22.9465 trillion won remained uncollected.')],
        status: {
          ko: '불법 외환거래·분식회계·사기대출 혐의.',
          en: 'Illegal foreign exchange deals, false accounting and fraudulent loans.',
        },
        leadSource: 'en-2026-09-06-daewoo-forfeiture',
      },
      {
        key: 'kim-return-2005',
        depth: 0,
        kind: 'event',
        labels: { then: '김우중 귀국·자수', now: '김우중 귀국·자수' },
        eventIds: ['evt-2005-06-14-kim-returns'],
        money: [F('sed-10445219', '5년8개월 해외 도피 뒤 인천공항으로 귀국, 검찰 자수.', 'Returned through Incheon airport after five years and eight months abroad and surrendered.')],
        after: [F('sed-12500623', '2006-11 서울고법, 추징금 17조9,253억원.', 'Seoul High Court: 17.9253 trillion won in Nov 2006.')],
        status: { ko: '해외 도피 생활을 마치고 귀국.', en: 'Returned after years abroad.' },
        leadSource: 'sed-10445219',
      },
      {
        key: 'orion-electric',
        depth: 0,
        kind: 'company',
        labels: { then: '오리온전기', now: '오리온전기', mid: '오리온전기 (매틀린)' },
        affiliateId: 'orion-electric',
        eventIds: ['evt-2005-04-orion'],
        money: [F('sed-10444915', '2005-04 매틀린 패터슨이 인수.', 'MatlinPatterson acquired it in April 2005.')],
        after: [F('gap-succ-orion-electric', '이후 상태는 GAP.', 'Later status is a GAP.')],
        status: { ko: '워크아웃을 마친 전자부품 회사.', en: 'An electronic parts company out of workout.' },
        leadSource: 'sed-10444915',
      },
      {
        key: 'gap-2005-ruling',
        depth: 0,
        kind: 'gap',
        labels: { then: '2005 대법원 판결 당시 기사', now: '2005 대법원 판결 당시 기사' },
        eventIds: [],
        gapIds: ['gap-cont-court-rulings'],
        money: [],
        after: [F('en-2026-09-06-daewoo-forfeiture', '2019·2026년 회고 기사로만 인용했다. (gap-cont-court-rulings)', 'Cited only through 2019 and 2026 retrospectives. (gap-cont-court-rulings)')],
        status: { ko: '당시 지면 기사가 필요한 항목.', en: 'Needs the article printed at the time.' },
        leadSource: 'en-2026-09-06-daewoo-forfeiture',
      },
    ],
  },
  {
    year: 2023,
    counter: { ko: '승계 9 · GAP 1', en: '9 successors · 1 gap' },
    note: { ko: '2023-05-23 한화오션 출범 · 03-22 KG 모빌리티', en: 'Hanwha Ocean 2023-05-23 · KG Mobility 2023-03-22' },
    branches: [
      {
        key: 'daewoo-shipbuilding',
        depth: 0,
        kind: 'company',
        labels: { then: '대우조선해양', now: '한화오션', mid: '대우조선해양' },
        affiliateId: 'daewoo-shipbuilding',
        eventIds: ['evt-2023-05-23-hanwha-ocean'],
        money: [F('sed-13680252', '2023-05-23 거제 임시주총에서 한화오션으로 사명 변경.', 'Renamed Hanwha Ocean at a Geoje EGM on 2023-05-23.')],
        after: [F('en-2026-04-28-ftc-hanwha-dsme', '공정위 시정조치가 2029년 5월까지 연장.', 'The FTC remedies run to May 2029.')],
        status: { ko: '한화그룹으로 넘어간 조선사.', en: 'The shipbuilder that moved to Hanwha.' },
        leadSource: 'sed-13680252',
      },
      {
        key: 'ssangyong-motor',
        depth: 0,
        kind: 'company',
        labels: { then: '쌍용자동차', now: 'KG 모빌리티', mid: '쌍용자동차' },
        affiliateId: 'ssangyong-motor',
        eventIds: ['evt-2023-03-22-kg-mobility'],
        money: [F('sed-13624008', '2023-03-22 주총에서 KG 모빌리티로 확정.', 'Confirmed as KG Mobility at the 2023-03-22 shareholders’ meeting.')],
        after: [F('en-2026-08-03-kg-mobility', '2026 중국 기업 1,080억원 투자 유치.', 'Attracted 108 billion won from a Chinese investor in 2026.')],
        status: { ko: 'KG그룹이 인수한 자동차 회사.', en: 'The carmaker bought by KG Group.' },
        leadSource: 'sed-13624008',
      },
      {
        key: 'daewoo-securities',
        depth: 0,
        kind: 'company',
        labels: { then: '대우증권', now: '미래에셋증권', mid: '미래에셋증권' },
        affiliateId: 'daewoo-securities',
        eventIds: ['evt-2016-12-29-mirae-asset-daewoo', 'evt-2021-03-mirae-asset-securities'],
        money: [F('sed-11499665', '2016-12-29 통합 미래에셋대우 출범.', 'Mirae Asset Daewoo launched on 2016-12-29.')],
        after: [F('en-2026-04-01-mirae-brands', '2026년 브랜드 100위 13위.', 'Ranked 13th in the 2026 Top 100 Brands.')],
        status: { ko: '2021년 ‘대우’를 뗀 증권사.', en: 'The brokerage that dropped “Daewoo” in 2021.' },
        leadSource: 'sed-13005053',
      },
      {
        key: 'daewoo-international',
        depth: 0,
        kind: 'company',
        labels: { then: '대우인터내셔널', now: '포스코인터내셔널', mid: '포스코인터내셔널' },
        affiliateId: 'daewoo-international',
        eventIds: ['evt-2019-04-posco-international'],
        money: [F('sed-10827577', '2010-11 포스코 계열사로 편입.', 'Became a POSCO affiliate on 2010-11-01.')],
        after: [F('en-2026-11-19-posco-intl', '포스코인터내셔널 이름으로 남아 있다.', 'Still carries the POSCO International name.')],
        status: { ko: '포스코그룹 무역회사.', en: 'POSCO Group’s trading company.' },
        leadSource: 'sed-13005053',
      },
      {
        key: 'daewoo-machinery',
        depth: 0,
        kind: 'company',
        labels: { then: '대우종합기계', now: '현대두산인프라코어', mid: '현대두산인프라코어' },
        affiliateId: 'daewoo-machinery',
        eventIds: ['evt-2021-hyundai-doosan-infracore', 'evt-2021-07-27-ftc-approval'],
        money: [F('sed-13139989', '공정위가 현대제뉴인의 34.4% 취득을 승인(2021-07-27).', 'The FTC approved Hyundai Genuine’s 34.4% stake (2021-07-27).')],
        after: [F('gap-succ-daewoo-machinery', '2026 HD건설기계 합병 보도 — 잇는 기사 미확인.', 'A 2026 report says it merged into HD Construction Equipment; the linking article is unverified.')],
        status: { ko: '현대중공업그룹 계열 건설기계.', en: 'Hyundai Heavy’s construction equipment arm.' },
        leadSource: 'sed-13139989',
      },
      {
        key: 'daewoo-enc',
        depth: 0,
        kind: 'company',
        labels: { then: '대우건설', now: '대우건설(중흥그룹)', mid: '대우건설' },
        affiliateId: 'daewoo-enc',
        eventIds: ['evt-2021-jungheung'],
        money: [F('sed-10843236', '2010-12 산업은행 PEF가 1조원 유상증자에 참여.', 'KDB’s PEF joined a 1 trillion won rights issue in Dec 2010.')],
        after: [F('en-2026-08-06-daewoo-enc-ceo', '2021 중흥그룹 인수 뒤에도 이름 유지.', 'Kept the name after Jungheung Group bought it in 2021.')],
        status: { ko: '중흥그룹 계열 건설사.', en: 'Jungheung Group’s construction company.' },
        leadSource: 'en-2026-08-06-daewoo-enc-ceo',
      },
      {
        key: 'daewoo-motor',
        depth: 0,
        kind: 'company',
        labels: { then: '대우자동차', now: '한국지엠', mid: '한국지엠' },
        affiliateId: 'daewoo-motor',
        eventIds: ['evt-2011-01-20-gm-korea'],
        money: [F('sed-10854376', '2011-01-20 GM대우가 한국지엠으로, 쉐보레 브랜드로.', 'GM Daewoo became GM Korea on 2011-01-20, moving to Chevrolet.')],
        after: [F('en-2026-04-10-gm-korea', '2026 GM 지분 76.96%.', 'GM held 76.96% in 2026.')],
        status: { ko: 'GM 계열 자동차회사.', en: 'GM’s Korean carmaker.' },
        leadSource: 'sed-10854376',
      },
      {
        key: 'daewoo-electronics',
        depth: 0,
        kind: 'company',
        labels: { then: '대우전자', now: '위니아대우', mid: '위니아대우' },
        affiliateId: 'daewoo-electronics',
        eventIds: ['evt-2018-02-09-daeyu', 'evt-2019-12-10-daewoo-names'],
        money: [F('sed-11808852', '2018-02 대유그룹이 동부대우전자 인수.', 'Daeyu Group bought Dongbu Daewoo Electronics in Feb 2018.')],
        after: [F('gap-trans-electronics-daeyu', '종결일·사명 변경일은 미확인 — GAP.', 'The closing and renaming dates are unverified — a GAP.')],
        status: { ko: '대유그룹 계열 가전사.', en: 'Daeyu Group’s appliance company.' },
        leadSource: 'sed-12499840',
      },
      {
        key: 'diners-club-korea',
        depth: 0,
        kind: 'company',
        labels: { then: '다이너스클럽 코리아', now: '현대카드', mid: '현대카드' },
        affiliateId: 'diners-club-korea',
        eventIds: ['evt-2005-06-13-hyundai-card'],
        money: [F('en-2026-11-18-hyundai-card', '현대차·기아·현대커머셜 합산 78.04%.', '78.04% across Hyundai Motor, Kia and Hyundai Commercial.')],
        after: [F('gap-trans-diners-hyundai', '인수 시점 미확인 — GAP.', 'The purchase date is unverified — a GAP.')],
        status: { ko: '현대차그룹 카드사.', en: 'Hyundai Motor Group’s card company.' },
        leadSource: 'en-2026-11-18-hyundai-card',
      },
      {
        key: 'gap-2023-infracore',
        depth: 0,
        kind: 'gap',
        labels: { then: 'HD건설기계 합병 보도', now: 'HD건설기계 합병 보도' },
        eventIds: [],
        gapIds: ['gap-succ-daewoo-machinery'],
        money: [],
        after: [F('sed-13224617', '현대두산인프라코어→HD현대인프라코어 연결 기사 미확인. (gap-succ-daewoo-machinery)', 'No article links Hyundai Doosan Infracore to HD Hyundai Infracore. (gap-succ-daewoo-machinery)')],
        status: { ko: '확인하지 못한 사명 연결.', en: 'An unverified renaming chain.' },
        leadSource: 'sed-13224617',
      },
    ],
  },
  {
    year: 2026,
    counter: { ko: '청산·승계·GAP', en: 'successors & gaps' },
    note: { ko: '미확인 21건 · 추징금 22조9,465억원 미환수', en: '21 gaps · 22.9465 trillion won of penalties uncollected' },
    branches: [
      {
        key: 'daewoo-shipbuilding',
        depth: 0,
        kind: 'company',
        labels: { then: '대우조선해양', now: '한화오션', mid: '한화오션' },
        affiliateId: 'daewoo-shipbuilding',
        eventIds: ['evt-2023-05-23-hanwha-ocean'],
        money: [F('en-2026-10-05-kdb-stakes', '산업은행이 1999 지원·2015 분식회계로 확보한 지분을 정리 중.', 'KDB is unwinding the stake it gained through 1999 support and the 2015 scandal.')],
        after: [F('en-2026-04-28-ftc-hanwha-dsme', '공정위 결합 시정조치, 2029년 5월까지.', 'The FTC’s merger remedies run to May 2029.')],
        status: { ko: '한화그룹 조선 계열.', en: 'Hanwha Group’s shipbuilder.' },
        leadSource: 'en-2026-04-28-ftc-hanwha-dsme',
      },
      {
        key: 'kai-2026',
        depth: 0,
        kind: 'company',
        labels: { then: '대우중공업 항공부문', now: '한국항공우주산업(KAI)', mid: 'KAI' },
        affiliateId: 'daewoo-heavy-aerospace',
        eventIds: ['evt-1999-10-01-kai'],
        money: [F('en-2026-08-20-kai-ownership', '한화 15.89% 2대 주주 · 수은 26.41%.', 'Hanwha 15.89% as second-largest; Eximbank 26.41%.')],
        after: [F('en-2026-08-20-kai-ownership', '한화가 15%를 넘겨 공정위 기업결합 심사를 신청.', 'Hanwha passed 15% and filed for a merger review.')],
        status: { ko: '1999년 빅딜로 만들어진 항공사.', en: 'The aerospace company created by the 1999 big deal.' },
        leadSource: 'en-2026-08-20-kai-ownership',
      },
      {
        key: 'forfeiture-2026',
        depth: 0,
        kind: 'event',
        labels: { then: '㈜대우 추징금', now: '독립몰수제 (2026-08-20)' },
        eventIds: ['evt-2026-08-20-forfeiture'],
        money: [F('en-2026-09-06-daewoo-forfeiture', '대우 관련 추징금 22조9,465억원이 아직 걷히지 않았다.', '22.9465 trillion won of Daewoo-related penalties remain uncollected.')],
        after: [F('en-2026-09-06-daewoo-forfeiture', '당사자가 숨져도 몰수·추징을 청구할 수 있게 됐다.', 'Forfeiture can now be claimed even when the person is dead or abroad.')],
        status: { ko: '법인은 없고 추징금만 남았다.', en: 'No company left; only the penalty.' },
        leadSource: 'en-2026-09-06-daewoo-forfeiture',
      },
      {
        key: 'daewoo-machinery',
        depth: 0,
        kind: 'company',
        labels: { then: '대우종합기계', now: '현대두산인프라코어', mid: '현대두산인프라코어' },
        affiliateId: 'daewoo-machinery',
        eventIds: ['evt-2021-hyundai-doosan-infracore'],
        money: [F('sed-13139989', '2021-07-27 공정위 인수 승인.', 'FTC approval on 2021-07-27.')],
        after: [F('gap-succ-daewoo-machinery', 'HD건설기계 합병 보도 — 잇는 기사 미확인.', 'Reported merger into HD Construction Equipment; linking article unverified.')],
        status: { ko: '마지막 확인 2021년 상태.', en: 'Last verified state: 2021.' },
        leadSource: 'sed-13224617',
      },
      {
        key: 'daewoo-electronics',
        depth: 0,
        kind: 'company',
        labels: { then: '대우전자', now: '위니아대우', mid: '위니아대우' },
        affiliateId: 'daewoo-electronics',
        eventIds: ['evt-2019-12-10-daewoo-names'],
        money: [F('sed-12499840', '2019-12 기준 위니아대우.', 'Winia Daewoo as of Dec 2019.')],
        after: [F('gap-succ-daewoo-electronics', '2019년 이후 상태 미확인.', 'Status after 2019 unverified.')],
        status: { ko: '마지막 확인 2019년 상태.', en: 'Last verified state: 2019.' },
        leadSource: 'sed-12499840',
      },
      {
        key: 'daewoo-enc',
        depth: 0,
        kind: 'company',
        labels: { then: '대우건설', now: '대우건설(중흥그룹)', mid: '대우건설' },
        affiliateId: 'daewoo-enc',
        eventIds: ['evt-2021-jungheung'],
        money: [F('en-2026-08-06-daewoo-enc-ceo', '2021 중흥그룹 인수 뒤에도 이름 유지.', 'Kept its name after Jungheung Group bought it in 2021.')],
        after: [F('gap-cont-jungheung-2021', '중흥 인수는 2026 영문 기사만 인용 — 국문 기사 GAP.', 'The takeover is cited only from a 2026 English piece; the Korean article is a GAP.')],
        status: { ko: '중흥그룹 계열 건설사.', en: 'Jungheung Group’s construction company.' },
        leadSource: 'en-2026-08-06-daewoo-enc-ceo',
      },
      {
        key: 'daewoo-international',
        depth: 0,
        kind: 'company',
        labels: { then: '대우인터내셔널', now: '포스코인터내셔널', mid: '포스코인터내셔널' },
        affiliateId: 'daewoo-international',
        eventIds: ['evt-2019-04-posco-international'],
        money: [F('en-2026-08-07-posco-holdings', '2026 포스코홀딩스가 지분 일부를 매각해 2.5조원 확보.', 'In 2026 POSCO Holdings raised 2.5 trillion won selling part of its stake.')],
        after: [F('en-2026-11-19-posco-intl', '옛 대우인터내셔널 출신 인물이 회사를 설명하는 기사.', 'An article describing the company through a Daewoo International alumnus.')],
        status: { ko: '포스코그룹 무역회사.', en: 'POSCO Group’s trading company.' },
        leadSource: 'en-2026-08-07-posco-holdings',
      },
      {
        key: 'daewoo-securities',
        depth: 0,
        kind: 'company',
        labels: { then: '대우증권', now: '미래에셋증권', mid: '미래에셋증권' },
        affiliateId: 'daewoo-securities',
        eventIds: ['evt-2021-03-mirae-asset-securities'],
        money: [F('en-2026-04-01-mirae-brands', '2026 브랜드 100위 13위.', '13th in the 2026 Top 100 Brands.')],
        after: [F('gap-trans-mirae-preferred-bidder', '2015-12 우선협상대상자 선정 기사 미확인.', 'No article on the Dec 2015 preferred-bidder selection.')],
        status: { ko: '미래에셋그룹 증권사.', en: 'Mirae Asset Group’s brokerage.' },
        leadSource: 'en-2026-04-01-mirae-brands',
      },
      {
        key: 'daewoo-motor',
        depth: 0,
        kind: 'company',
        labels: { then: '대우자동차', now: '한국지엠', mid: '한국지엠' },
        affiliateId: 'daewoo-motor',
        eventIds: ['evt-2011-01-20-gm-korea'],
        money: [F('en-2026-04-10-gm-korea', 'GM 76.96% 최대주주.', 'GM holds 76.96% as largest shareholder.')],
        after: [F('en-2026-04-10-gm-korea', '철수설 속 3조원 배당 보도.', 'Reported dividends of up to 3 trillion won amid exit rumours.')],
        status: { ko: 'GM 계열 자동차회사.', en: 'GM’s Korean carmaker.' },
        leadSource: 'en-2026-04-10-gm-korea',
      },
      {
        key: 'ssangyong-motor',
        depth: 0,
        kind: 'company',
        labels: { then: '쌍용자동차', now: 'KG 모빌리티', mid: 'KG 모빌리티' },
        affiliateId: 'ssangyong-motor',
        eventIds: ['evt-2023-03-22-kg-mobility'],
        money: [F('en-2026-08-03-kg-mobility', '2026 중국 기업에서 1,080억원 투자 유치.', 'Drew 108 billion won from a Chinese investor in 2026.')],
        after: [F('gap-trans-ssangyong-2004-2022', '마힌드라·회생 신청 구간은 GAP.', 'The Mahindra and receivership years are a GAP.')],
        status: { ko: 'KG그룹 자동차회사.', en: 'KG Group’s carmaker.' },
        leadSource: 'en-2026-08-03-kg-mobility',
      },
      {
        key: 'diners-club-korea',
        depth: 0,
        kind: 'company',
        labels: { then: '다이너스클럽 코리아', now: '현대카드', mid: '현대카드' },
        affiliateId: 'diners-club-korea',
        eventIds: ['evt-2005-06-13-hyundai-card'],
        money: [F('en-2026-11-18-hyundai-card', '현대차·기아·현대커머셜 합산 78.04%.', '78.04% across Hyundai Motor, Kia and Hyundai Commercial.')],
        after: [F('gap-trans-diners-hyundai', '인수 시점 미확인 — GAP.', 'The purchase date is unverified — a GAP.')],
        status: { ko: '현대차그룹 카드사.', en: 'Hyundai Motor Group’s card company.' },
        leadSource: 'en-2026-11-18-hyundai-card',
      },
    ],
  },
];

/** 연도 → 그 시점의 틀. 없는 연도는 가장 가까운 앞 시점을 쓴다. */
export function frameFor(year: TmYear): TmFrame {
  return TM_FRAMES.find((f) => f.year === year) ?? TM_FRAMES[0]!;
}

export function yearIndex(year: TmYear): number {
  const i = TM_YEARS.indexOf(year);
  return i < 0 ? 0 : i;
}

/** 가지의 시대별 표기: 1998~2000은 당시, 2005는 중간, 2023~2026은 오늘. */
export function nameAt(branch: TmBranch, year: TmYear): string {
  if (year <= 2000) return branch.labels.then;
  if (year === 2005) return branch.labels.mid ?? branch.labels.then;
  return branch.labels.now;
}

/**
 * 영문 화면에서 쓰는 회사 이름(데이터의 name.en). 2023~2026 시점은 승계 법인의 영문 이름을 쓴다.
 * 이름이 없는 줄(그룹 사건·GAP)은 null이라 화면이 한국어 표기를 그대로 쓴다.
 */
export function englishNameAt(branch: TmBranch, year: TmYear): string | null {
  if (!branch.affiliateId) return null;
  const a = affiliateById.get(branch.affiliateId);
  if (!a) return null;
  if (year >= 2023 && a.successor) return a.successor.name.en;
  return a.name.en;
}

/** 가지에 붙은 사건(데이터에서 확인된 것만). */
export function eventsOf(branch: TmBranch) {
  return branch.eventIds.map((id) => eventById.get(id)).filter((e): e is NonNullable<typeof e> => !!e);
}

/** 가지를 뒷받침하는 기사 ID 전부(사건 + 사실 + 승계 근거). 중복은 지운다. */
export function sourcesOf(branch: TmBranch): string[] {
  const ids = new Set<string>();
  for (const e of eventsOf(branch)) {
    for (const s of e.sourceArticle ? [e.sourceArticle] : []) ids.add(s.id);
    for (const s of e.additionalSources) ids.add(s.id);
  }
  for (const f of [...branch.money, ...branch.after]) for (const s of f.sources) ids.add(s);
  if (branch.affiliateId) {
    const a = affiliateById.get(branch.affiliateId);
    for (const s of a?.successor?.evidence ?? []) ids.add(s.id);
  }
  ids.add(branch.leadSource);
  return [...ids].filter((id) => !!daewoo.sources.find((s) => s.id === id));
}

/** 그 해의 기본 선택 가지(첫 줄). */
export function defaultBranchIndex(year: TmYear): number {
  const frame = frameFor(year);
  const i = frame.branches.findIndex((b) => b.kind !== 'gap');
  return i < 0 ? 0 : i;
}

export function textOf(x: Localized, lang: Lang): string {
  return lang === 'ko' ? x.ko : x.en;
}
