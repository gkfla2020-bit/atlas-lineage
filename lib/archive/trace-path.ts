/**
 * 첫 화면 'Trace Daewoo'가 보여 주는 한 줄 경로(v4, 2026-11-29).
 * ㈜대우 무역 부문(대우인터내셔널)이 2000년 분할된 뒤 포스코인터내셔널이 되기까지를
 * 데이터(daewoo.json의 전이·사건·출처)에서 그대로 읽는다. 날짜·이름·출처를 여기서 적지 않는다.
 */
import type { Lang, Localized } from '@/lib/types';
import { affiliateById, eventById, L, publisherLabel } from './load';

export interface TraceSource {
  id: string;
  title: string;
  publisher: string;
  publishedAt: string;
}
export interface TraceStep {
  date: string;
  eventId: string;
  title: Localized;
  sources: TraceSource[];
}
export interface TracePath {
  headline: Localized;
  steps: TraceStep[];
}

export const TRACE_AFFILIATE = 'daewoo-international';

export function tracePath(lang: Lang, affiliateId = TRACE_AFFILIATE): TracePath | null {
  const a = affiliateById.get(affiliateId);
  if (!a || !a.successor) return null;
  const steps: TraceStep[] = a.transitions
    .map((t) => eventById.get(t.eventId))
    .filter((e): e is NonNullable<typeof e> => !!e)
    .map((e) => ({
      date: e.date,
      eventId: e.id,
      title: e.title,
      sources: [e.sourceArticle, ...e.additionalSources].filter((s, i, all) => all.findIndex((x) => x.id === s.id) === i).map((s) => ({
        id: s.id,
        title: s.title,
        publisher: publisherLabel(s, lang),
        publishedAt: s.publishedAt,
      })),
    }));
  if (!steps.length) return null;
  const year = steps[0]!.date.slice(0, 4);
  const now = a.successor.name;
  return {
    headline: { en: `Trading arm spun off in ${year} → ${now.en}`, ko: `무역 부문 ${year}년 분할 → ${now.ko}` },
    steps,
  };
}

export const traceHeadline = (lang: Lang) => {
  const p = tracePath(lang);
  return p ? L(p.headline, lang) : '';
};
