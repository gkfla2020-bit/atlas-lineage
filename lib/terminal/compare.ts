/**
 * COMPARE(spec 06 요구 5, F6): 엔론 챕터 11(2001)과 대우 계열사 워크아웃(1999)의 1차 자료 두 개를
 * 80×25 화면에 위아래로 보여 준다. 인용문은 아카이브에 저장된 그대로이며, 두 사건에 대해 새 문장을 쓰지 않는다.
 * 2026-12-01: 웹의 팝업 창(SourceCompare)은 없앴다. 1998 화면 위에 현대식 창이 뜨고 SSH 화면과 달랐기 때문이다.
 * 이제 웹·SSH·telnet 모두 이 글자판 하나만 보여 준다.
 */
import type { Lang } from '@/lib/types';
import { bylineLabel, eventById, L, publisherLabel } from '@/lib/archive/load';
import { usCorpus } from '@/lib/archive/global';
import { secLabel } from '@/lib/archive/sec-label';
import { A, header, para, t } from './format';

/** 서울경제 당시 기사: 1999-08-26 채권단의 12개 계열사 워크아웃 선정. */
export const COMPARE_KR_EVENT_ID = 'evt-1999-08-26-workout';
/** 미국 SEC 공시: Enron Chapter 11 8-K. */
export const COMPARE_US_DOC_ID = 'sec-1024401-000102440101500046';
export const COMPARE_US_EVENT_ID = 'us-enron-2001-ch11';

const chars = (s: string) => Array.from(s).length;

export interface CompareRecords {
  kr: { event: NonNullable<ReturnType<typeof eventById.get>>; source: NonNullable<ReturnType<typeof eventById.get>>['sourceArticle']; quote: string };
  us: { doc: (typeof usCorpus.sources)[number]; event: (typeof usCorpus.companies)[number]['events'][number]; quote: string };
}

/** 두 기록을 아카이브에서 찾는다. 하나라도 없으면 null(화면도 명령도 아무것도 지어내지 않는다). */
export function compareRecords(): CompareRecords | null {
  const event = eventById.get(COMPARE_KR_EVENT_ID);
  const source = event?.sourceArticle;
  const doc = usCorpus.sources.find((s) => s.doc_id === COMPARE_US_DOC_ID);
  const usEvent = usCorpus.companies.flatMap((c) => c.events).find((e) => e.id === COMPARE_US_EVENT_ID);
  if (!event || !source || !doc || !usEvent) return null;
  return { kr: { event, source, quote: source.excerpt ?? '' }, us: { doc, event: usEvent, quote: doc.quote ?? '' } };
}

/** COMPARE 명령의 줄(ANSI). 기록이 없으면 안내 한 줄. */
export function compareLines(lang: Lang, cols: number): string[] {
  const r = compareRecords();
  if (!r) return [t(lang, ' COMPARE: the two records are not in the archive.', ' 원문 대조: 두 기록이 아카이브에 없습니다.')];
  const { kr, us } = r;
  // Named by event and year (design-copy-rules 2), not "two collapses": a workout is not a collapse.
  const out: string[] = [...header(t(lang, 'COMPARE :: Enron, Chapter 11 (2001) · Daewoo affiliates, workout (1999)', '원문 대조 :: 엔론 챕터 11(2001) · 대우 계열사 워크아웃(1999)'), cols)];
  out.push(A.b(t(lang, ' [1] U.S. SEC FILING', ' [1] 미국 SEC 공시')));
  out.push(...para(`${us.event.date} · ${lang === 'ko' ? us.event.title.ko : (us.event.title.en ?? us.event.title.ko)}`, cols, '  '));
  out.push(...para(`${us.doc.publisher} · ${secLabel(us.doc, lang)}`, cols, '  ', A.d));
  out.push(...para(`"${us.quote}"`, cols, '  '));
  out.push(...para(t(lang, `Verbatim quote · ${chars(us.quote)} characters (max 200)`, `원문 인용 · ${chars(us.quote)}자 (200자 이내)`), cols, '  ', A.d));
  if (us.doc.url) out.push(...para(us.doc.url, cols, '  ', A.d));
  out.push('');
  out.push(A.b(t(lang, ' [2] SEOUL ECONOMIC DAILY · CONTEMPORARY', ' [2] 서울경제 당시 기사')));
  out.push(...para(`${kr.event.date} · ${L(kr.event.title, lang)}`, cols, '  '));
  out.push(...para(kr.source.title, cols, '  '));
  out.push(...para(`${publisherLabel(kr.source, lang)} · ${bylineLabel(kr.source, lang)} · ${kr.source.publishedAt}`, cols, '  ', A.d));
  out.push(...para(`"${kr.quote}"`, cols, '  '));
  out.push(...para(t(lang, `Verbatim excerpt · ${chars(kr.quote)} characters (max 200) · Korean original`, `본문 발췌 · ${chars(kr.quote)}자 (200자 이내)`), cols, '  ', A.d));
  out.push(...para(kr.source.url, cols, '  ', A.d));
  return out;
}
