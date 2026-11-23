/**
 * Mockup archivist: no LLM. Each prepared answer is a list of archive events; every
 * sentence is that event's own vetted summary from daewoo.json, cited to its source.
 * Questions that match nothing get the fixed "not recorded" reply.
 */
import type { CrossCheck, Lang, Localized, SourceArticle } from '@/lib/types';
import { eventById, eventNo, L } from '@/lib/archive/load';

export interface ArchivistSentence {
  text: string;
  eventNo: number;
  eventId: string;
  source: SourceArticle;
  /** Editor's correction on the cited article (the excerpt itself stays verbatim). */
  editorNote: string | null;
  /**
   * When the cited article is corrected, the sentence's date rests on these records instead.
   * They are date cross-checks, not Seoul Economic Daily sources.
   */
  dateBasis: CrossCheck[];
}

export interface ArchivistAnswer {
  matched: boolean;
  topic: string | null;
  sentences: ArchivistSentence[];
  text: string;
}

interface Prepared {
  id: string;
  question: Localized;
  keywords: string[];
  exclude?: string[];
  events: string[];
}

export const PREPARED: Prepared[] = [
  {
    id: 'dsme',
    question: { en: 'What happened to Daewoo Shipbuilding?', ko: '대우조선해양은 어떻게 됐나요?' },
    keywords: ['shipbuild', 'dsme', 'hanwha ocean', 'okpo', 'shipyard', '조선', '한화오션', '옥포'],
    events: ['evt-1999-kdb-dsme', 'evt-2001-08-23-dsme-exit', 'evt-2023-05-23-hanwha-ocean'],
  },
  {
    id: 'motor',
    question: { en: 'How did Daewoo Motor become GM Korea?', ko: '대우자동차는 어떻게 한국GM이 됐나요?' },
    keywords: ['motor', 'gm ', 'gm?', 'chevrolet', '대우차', '자동차', '한국gm', '한국지엠', '지엠'],
    exclude: ['ssangyong', '쌍용', 'sales', '판매'],
    events: ['evt-2000-11-motor-default', 'evt-2002-04-30-gm-sale', 'evt-2011-01-20-gm-korea'],
  },
  {
    id: 'collapse',
    question: { en: 'Why did the Daewoo Group collapse in 1999?', ko: '대우그룹은 1999년에 왜 무너졌나요?' },
    keywords: ['collapse', 'workout', 'dissol', 'crisis', 'fall', 'break', '1999', '붕괴', '워크아웃', '해체', '몰락'],
    events: ['evt-1999-07-19-new-funds', 'evt-1999-08-26-workout', 'evt-2000-04-group-dissolved'],
  },
  {
    id: 'securities',
    question: { en: 'Where did Daewoo Securities go?', ko: '대우증권은 어디로 갔나요?' },
    keywords: ['securities', 'mirae', 'broker', '증권', '미래에셋'],
    events: ['evt-2016-04-07-mirae-closing', 'evt-2016-12-29-mirae-asset-daewoo', 'evt-2021-03-mirae-asset-securities'],
  },
  {
    id: 'kim',
    question: { en: 'Who was Kim Woo-choong?', ko: '김우중 회장은 누구인가요?' },
    keywords: ['kim', 'woo-choong', 'chairman', 'founder', '김우중', '회장', '창업'],
    events: ['evt-1967-03-22-founding', 'evt-2005-06-14-kim-returns', 'evt-2019-12-09-kim-dies'],
  },
];

export const NOT_RECORDED: Localized = {
  en: 'This information is not recorded in the archive.',
  ko: '아카이브에 기록되지 않은 정보입니다.',
};

export function ask(question: string, lang: Lang): ArchivistAnswer {
  const q = question.toLowerCase().trim();
  let best: Prepared | null = null;
  let bestScore = 0;
  if (q.length > 0) {
    for (const p of PREPARED) {
      if (p.exclude?.some((k) => q.includes(k))) continue;
      const score = p.keywords.reduce((n, k) => (q.includes(k) ? n + k.length : n), 0);
      if (score > bestScore) {
        best = p;
        bestScore = score;
      }
    }
  }
  if (!best) return { matched: false, topic: null, sentences: [], text: L(NOT_RECORDED, lang) };
  const sentences = best.events.map((id) => {
    const e = eventById.get(id)!;
    const corrected = [e.sourceArticle, ...e.additionalSources].find((s) => s.editorNote);
    return {
      text: L(e.summary, lang),
      eventNo: eventNo.get(id)!,
      eventId: id,
      source: e.sourceArticle,
      editorNote: corrected ? L(corrected.editorNote, lang) : null,
      dateBasis: corrected ? (e.crossChecks ?? []) : [],
    };
  });
  return { matched: true, topic: best.id, sentences, text: sentences.map((s) => s.text).join(' ') };
}
