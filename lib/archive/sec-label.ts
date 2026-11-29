/**
 * SEC 공시 표기(v4, 2026-11-29; .kiro/steering/design-copy-rules.md 3항).
 * 회계연도(또는 8-K의 보고 기준일)와 제출일을 따로 적는다. 제출일은 사건일이 아니다.
 *   연차보고서: 'FY1998 10-K · filed Mar 31, 1999' (FY = 회계연도가 끝난 해, 데이터의 period)
 *   수시보고서: '8-K · report date Dec 2, 2001 · filed Dec 3, 2001'
 * 날짜는 데이터(us-corpus.json의 period · filed)에서만 읽는다.
 */
import type { Lang } from '@/lib/types';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '1999-03-31' → 'Mar 31, 1999' (en) / '1999-03-31' (ko). 형식이 아니면 그대로. */
export function secDate(iso: string, lang: Lang = 'en'): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  if (lang === 'ko') return `${m[1]}-${m[2]}-${m[3]}`;
  return `${MON[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

export interface SecDocLike {
  form?: string | null;
  period?: string | null;
  filed?: string | null;
}

export function isAnnual(form: string): boolean {
  return /^10-K/.test(form);
}

/** 화면에 쓰는 한 줄. form이 없으면 빈 문자열. */
export function secLabel(d: SecDocLike, lang: Lang = 'en'): string {
  if (!d.form) return '';
  const ko = lang === 'ko';
  const filed = d.filed ? (ko ? `제출 ${secDate(d.filed, lang)}` : `filed ${secDate(d.filed, lang)}`) : '';
  if (isAnnual(d.form)) {
    const fy = d.period && /^\d{4}/.test(d.period) ? `FY${d.period.slice(0, 4)} ` : '';
    return [`${fy}${d.form}`, filed].filter(Boolean).join(' · ');
  }
  const report = d.period ? (ko ? `보고 기준일 ${secDate(d.period, lang)}` : `report date ${secDate(d.period, lang)}`) : '';
  return [d.form, report, filed].filter(Boolean).join(' · ');
}
