/**
 * 미국 비교 사례 표기(v4, 2026-11-29; design-copy-rules 2항).
 * '흥함/망함', 'survived/dead' 같은 이분법을 쓰지 않고, 데이터에 있는 사건을 이름과 해로 적는다.
 *   예: Eastman Kodak → 'Chapter 11, 2012 · emerged 2013'
 * 묶음은 사건으로 나눈다: Chapter 11 신청 기록이 있는 회사 / 없는 회사.
 * 데이터의 `cohort` 값은 선정 근거로만 남고 화면에는 나오지 않는다.
 */
import type { Lang, Localized } from '@/lib/types';

export const US_SECTION: Localized = { en: '10 selected U.S. case studies', ko: '미국 사례 10곳(선정)' };

type Ev = { type: string; date: string };

const EVENT_LABEL: Record<string, Localized> = {
  chapter11: { en: 'Chapter 11, {y}', ko: '파산보호 신청(Chapter 11) {y}' },
  emergence: { en: 'emerged {y}', ko: '회생 졸업 {y}' },
  plan_effective: { en: 'plan effective {y}', ko: '회생계획 발효 {y}' },
  liquidation: { en: 'liquidated {y}', ko: '청산 {y}' },
  split_off: { en: 'split-off {y}', ko: '분사 {y}' },
  asset_sale: { en: 'asset sale {y}', ko: '자산 매각 {y}' },
  merger: { en: 'merger {y}', ko: '합병 {y}' },
  rename: { en: 'renamed {y}', ko: '사명 변경 {y}' },
  acquisition: { en: 'acquisition {y}', ko: '인수 {y}' },
};
/** 앞에 올 사건(구조조정 쪽이 먼저). */
const ORDER = ['chapter11', 'emergence', 'plan_effective', 'liquidation', 'split_off', 'merger', 'asset_sale', 'rename', 'acquisition'];

export function hasChapter11(events: readonly Ev[]): boolean {
  return events.some((e) => e.type === 'chapter11');
}

/** 사건 단위 한 줄(최대 `max`개, 날짜 순). 해당 사건이 없으면 빈 문자열. */
export function usCaseTag(events: readonly Ev[], lang: Lang, max = 3): string {
  const picked = events
    .filter((e) => e.type in EVENT_LABEL)
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type) || a.date.localeCompare(b.date))
    .filter((e, i, all) => all.findIndex((x) => x.type === e.type) === i)
    .slice(0, max)
    .sort((a, b) => a.date.localeCompare(b.date));
  return picked.map((e) => (EVENT_LABEL[e.type]?.[lang] ?? e.type).replace('{y}', e.date.slice(0, 4))).join(' · ');
}

/** 그래프·GO US 묶음 이름(사건 기준). */
export function usGroupLabel(ch11: boolean): Localized {
  return ch11
    ? { en: 'U.S. · Chapter 11 filed', ko: '미국 · 파산보호 신청 기록 있음' }
    : { en: 'U.S. · no Chapter 11 on record', ko: '미국 · 파산보호 신청 기록 없음' };
}
