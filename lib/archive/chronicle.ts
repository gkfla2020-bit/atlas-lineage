/**
 * 서울경제 기사로 읽는 연대기(2026-11-30, 하림님: 「회사마다 서울경제 기사로 읽는 연대기」).
 *
 * 한 회사(또는 대우그룹 전체)의 사건을 날짜 순으로 놓고, 사건마다 그것을 전한 기사를 한 번씩만 넣는다.
 * 그 회사의 2026년 상태를 전한 기사(후속 기록의 근거)는 맨 끝에. 모든 줄은 data/groups/daewoo.json에서 읽는다.
 * 서울경제가 쓴 기사는 앱에서 전문을 보여 준다(결재 2026-11-30, 앱에서만). 통신사 전재는 우리 문장만.
 */
import type { Lang, Localized } from '@/lib/types';
import { affiliateById, daewoo, events, L, publisherLabel, bylineLabel } from './load';

export interface ChronicleEntry {
  sourceId: string;
  title: string;
  publisher: string;
  byline: string;
  publishedAt: string;
  url: string;
  kind: 'contemporary' | 'retrospective' | 'status';
  wire: boolean;
  /** 전문을 앱에서 보여 줄 수 있는 기사(서울경제가 쓴 것). */
  fullText: boolean;
  /** 이 기사가 전하는 사건(없으면 2026년 상태). */
  eventId: string | null;
  eventDate: string;
  eventTitle: Localized;
}

export interface Chronicle {
  headline: Localized;
  entries: ChronicleEntry[];
}

const SED = /^https:\/\/(www|en)\.sedaily\.com\//;

export const GROUP_KEYS = /^(daewoo|daewoo group|대우|대우그룹)$/i;

/** affiliateId가 null이면 대우그룹 전체. */
export function chronicleFor(affiliateId: string | null, lang: Lang): Chronicle | null {
  const a = affiliateId ? affiliateById.get(affiliateId) : null;
  if (affiliateId && !a) return null;
  const own = a ? new Set(a.transitions.map((t) => t.eventId)) : null;
  const picked = events.filter((e) => !a || e.affiliateIds.includes(a.id) || own!.has(e.id));
  const seen = new Set<string>();
  const entries: ChronicleEntry[] = [];
  const add = (s: (typeof picked)[number]['sourceArticle'], eventId: string | null, eventDate: string, eventTitle: Localized, kind?: ChronicleEntry['kind']) => {
    if (seen.has(s.id)) return;
    seen.add(s.id);
    entries.push({
      sourceId: s.id,
      title: s.title,
      publisher: publisherLabel(s, lang),
      // 기자 이름이 없는 기사는 비워 둔다(「기자명 표기 없음」을 줄마다 반복하지 않는다).
      byline: s.byline ? bylineLabel(s, lang) : '',
      publishedAt: s.publishedAt,
      url: s.url,
      kind: kind ?? s.kind,
      wire: !!s.wire,
      fullText: !s.wire && SED.test(s.url),
      eventId,
      eventDate,
      eventTitle,
    });
  };
  for (const e of picked) for (const s of [e.sourceArticle, ...e.additionalSources]) add(s, e.id, e.date, e.title);
  if (a?.successor) {
    const now: Localized = { en: `2026: ${a.successor.name.en}`, ko: `2026년: ${a.successor.name.ko}` };
    for (const s of a.successor.evidence) add(s, null, a.successor.asOf, now, 'status');
  }
  const headline: Localized = a
    ? a.successor
      ? { en: `${a.name.en} → ${a.successor.name.en}, in Seoul Economic Daily articles`, ko: `${a.name.ko} → ${a.successor.name.ko}, 서울경제 기사로 읽기` }
      : { en: `${a.name.en}, in Seoul Economic Daily articles`, ko: `${a.name.ko}, 서울경제 기사로 읽기` }
    : { en: `${daewoo.name.en} 1967-2026, in Seoul Economic Daily articles`, ko: `${daewoo.name.ko} 1967-2026, 서울경제 기사로 읽기` };
  return { headline, entries };
}

export const chronicleTitle = (c: Chronicle, lang: Lang) => L(c.headline, lang);
