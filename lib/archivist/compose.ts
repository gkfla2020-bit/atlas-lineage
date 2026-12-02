/**
 * Ask the archive (P1): no language model, no outside knowledge. The composer finds the
 * company (or year, or prepared topic) in the question, picks the matching archive events,
 * and answers with each event's own vetted summary, one cited sentence per event.
 * Anything the records do not cover (gaps, prices, predictions) gets a refusal that says why.
 */
import type { CrossCheck, Lang, Localized, SourceArticle } from '@/lib/types';
import { affiliateById, daewoo, eventById, eventNo, events, L } from '@/lib/archive/load';
import { PublicRepo } from '@/lib/archive/repo';
import { OWNERSHIP_TRANSITIONS } from '@/lib/types';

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
  /** Matched company id, when the question named one. */
  entity?: string | null;
  /** Uncited context from the records themselves (as-of date, recorded gaps). Never a claim. */
  notes?: string[];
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
    keywords: ['kim', 'woo-choong', 'chairman', 'founder', 'set up', 'started', 'founded', 'established', '김우중', '회장', '창업', '설립', '세웠'],
    events: ['evt-1967-03-22-founding', 'evt-2005-06-14-kim-returns', 'evt-2019-12-09-kim-dies'],
  },
];

export const NOT_RECORDED: Localized = {
  en: 'This information is not recorded in the archive.',
  ko: '아카이브에 기록되지 않은 정보입니다.',
};


/* ---------- question understanding (rules only) ---------- */

/** Lowercase, drop spaces and punctuation so "Daewoo E&C", "daewoo e&c" and "대우 건설" compare equal. */
function norm(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/\(주\)/g, '㈜')
    .replace(/[\s.,·・'’"()\-–&?!]/g, '');
}

const GENERIC = new Set(['daewoo', '대우']);

interface Alias {
  key: string;
  id: string;
}
const ALIASES: Alias[] = daewoo.affiliates
  .flatMap((a) => {
    const names = [a.name.en, a.name.ko, ...(a.aliases.en ?? []), ...(a.aliases.ko ?? [])];
    // "Daewoo Shipbuilding & Marine Engineering (DSME)" -> also the part before the parenthesis
    const bare = names.map((n) => n.replace(/\s*\(.*\)\s*$/, ''));
    return [...names, ...bare].map((n) => ({ key: norm(n), id: a.id }));
  })
  .filter((x) => x.key.length >= 3 && !GENERIC.has(x.key));

/** The company named in the question: the longest alias wins ("Daewoo Motor Sales" over "Daewoo Motor"). */
export function findEntity(question: string): string | null {
  const q = norm(question);
  let best: Alias | null = null;
  for (const a of ALIASES) if (q.includes(a.key) && (!best || a.key.length > best.key.length)) best = a;
  return best?.id ?? null;
}

const OUT_OF_SCOPE = /\b(price|prices|stock|stocks|market value|valuation|invest|investment|forecast|predict|salary|worth|will)\b|주가|주식|시세|시가총액|투자|전망|예측|연봉|될까|할까|일까요/i;
const WANT_GAPS = /\b(not known|unknown|unclear|missing|gaps?|don'?t know|not recorded)\b|모르|불명|공백|기록되지|확인되지/i;
const WANT_NOW = /\b(now|today|current|currently|still|present|where is|where are)\b|오늘|지금|현재|현황|아직|어디/i;
const WANT_OWNER = /\b(who owned|who owns|owner|owns|acquir\w*|bought|buy|buyer|sold|sale|takeover)\b|인수|소유|주인|매각|샀|누가|어느 회사/i;
const WANT_SUPPORT = /\b(support|bailout|rescue|workout|creditor|creditors|penalt\w*|fine|fines)\b|지원|워크아웃|채권단|추징|과징금/i;
const COURT = /\b(court|ruling|penalt\w*|fine|forfeit\w*)\b|법원|판결|추징|몰수/i;

type Intent = 'now' | 'owner' | 'support' | 'history';

function intentOf(q: string): Intent {
  if (WANT_NOW.test(q)) return 'now';
  if (WANT_OWNER.test(q)) return 'owner';
  if (WANT_SUPPORT.test(q)) return 'support';
  return 'history';
}

/** Year, optionally with month and day, as written in the question; null when none. */
export function findDate(question: string): string | null {
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const q = question.toLowerCase();
  let m = q.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = q.match(/(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
  if (m) return `${m[1]}-${m[2]!.padStart(2, '0')}-${m[3]!.padStart(2, '0')}`;
  m = q.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+(\d{4})/);
  if (m) return `${m[3]}-${String(months.indexOf(m[2]!) + 1).padStart(2, '0')}-${m[1]!.padStart(2, '0')}`;
  m = q.match(/\b(1[89]\d{2}|20\d{2})\b/);
  return m ? m[1]! : null;
}

/* ---------- answer assembly ---------- */

function sentenceOf(id: string, lang: Lang): ArchivistSentence {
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
}

function answer(topic: string | null, ids: string[], lang: Lang, entity: string | null, notes: string[] = []): ArchivistAnswer {
  const sentences = [...new Set(ids)].map((id) => sentenceOf(id, lang));
  return { matched: true, topic, sentences, text: sentences.map((s) => s.text).join(' '), entity, notes };
}

function refuse(lang: Lang, entity: string | null, notes: string[] = []): ArchivistAnswer {
  return { matched: false, topic: null, sentences: [], text: L(NOT_RECORDED, lang), entity, notes };
}

/** Keep the first two and the last three so a long lineage still reads as a short answer. */
function trim(ids: string[]): string[] {
  return ids.length <= 5 ? ids : [...ids.slice(0, 2), ...ids.slice(-3)];
}

const tx = (lang: Lang, en: string, ko: string) => (lang === 'ko' ? ko : en);

function gapNotes(affiliateId: string, lang: Lang): string[] {
  return PublicRepo.gapsFor(affiliateId).map((g) => `${L(g.subject, lang)}: ${L(g.why, lang)}`);
}

function aboutCompany(id: string, intent: Intent, lang: Lang): ArchivistAnswer {
  const a = affiliateById.get(id)!;
  const byDate = [...a.transitions].sort((x, y) => x.date.localeCompare(y.date));
  const all = byDate.map((t) => t.eventId).filter((eid) => eventById.has(eid));
  const gaps = gapNotes(id, lang);
  const name = L(a.name, lang).replace(/\s*\(.*\)\s*$/, '');

  if (intent === 'now' || intent === 'owner') {
    const owned = byDate.filter((t) => OWNERSHIP_TRANSITIONS.has(t.type) || t.type === 'renamed').map((t) => t.eventId);
    if (!a.successor || owned.length === 0) {
      return refuse(lang, id, [
        tx(lang, `${name}: no successor or ownership change is on record.`, `${name}: 기록된 후속 회사나 소유 변동이 없습니다.`),
        ...gaps,
      ]);
    }
    const last = owned.slice(-1);
    const s = a.successor;
    const when = s.current
      ? tx(lang, `Last verified ${s.asOf}.`, `${s.asOf} 기준으로 확인했습니다.`)
      : tx(lang, `Last verified state is ${s.asOf}; no later record.`, `마지막으로 확인된 상태는 ${s.asOf}이며 이후 기록은 없습니다.`);
    return answer(null, last, lang, id, [`${name} → ${L(s.name, lang)}. ${when}`]);
  }
  if (intent === 'support') {
    const sup = byDate.filter((t) => ['creditor-support', 'creditor-control', 'workout', 'workout-exit'].includes(t.type)).map((t) => t.eventId);
    if (sup.length === 0) return refuse(lang, id, [tx(lang, `${name}: no creditor support or workout is on record.`, `${name}: 기록된 채권단 지원이나 워크아웃이 없습니다.`)]);
    return answer(null, trim(sup), lang, id);
  }
  if (all.length === 0) return refuse(lang, id, gaps);
  return answer(null, trim(all), lang, id, gaps.slice(0, 1));
}

function byDateAnswer(date: string, question: string, lang: Lang): ArchivistAnswer | null {
  let list = events.filter((e) => e.date.startsWith(date));
  if (list.length === 0) return null;
  if (date.length === 4 && COURT.test(question)) {
    const court = list.filter((e) => e.type === 'court-ruling');
    if (court.length > 0) list = court;
  }
  if (list.length > 4) return null;
  return answer(null, list.map((e) => e.id), lang, null);
}

export function ask(question: string, lang: Lang): ArchivistAnswer {
  const raw = question.trim();
  if (!raw) return refuse(lang, null);
  const q = raw.toLowerCase();

  if (OUT_OF_SCOPE.test(q)) {
    return refuse(lang, findEntity(raw), [tx(lang, 'The archive holds dated events and cited articles only: no prices, valuations or predictions.', '아카이브에는 날짜가 있는 사건과 출처 기사만 있습니다. 주가, 가치, 전망은 없습니다.')]);
  }
  const entity = findEntity(raw);
  if (entity && WANT_GAPS.test(q)) {
    const gaps = gapNotes(entity, lang);
    return refuse(lang, entity, gaps.length ? gaps : [tx(lang, 'No gap is recorded for this company.', '이 회사에 기록된 공백은 없습니다.')]);
  }
  if (entity) return aboutCompany(entity, intentOf(q), lang);

  const date = findDate(raw);
  if (date) {
    const a = byDateAnswer(date, raw, lang);
    if (a) return a;
  }

  // Group-level topics (collapse, founder, ...): the prepared lists of vetted events.
  let best: Prepared | null = null;
  let bestScore = 0;
  for (const p of PREPARED) {
    if (p.exclude?.some((k) => q.includes(k))) continue;
    const score = p.keywords.reduce((n, k) => (q.includes(k) ? n + k.length : n), 0);
    if (score > bestScore) {
      best = p;
      bestScore = score;
    }
  }
  if (best) return answer(best.id, best.events, lang, null);
  const hints = groupHints(raw, lang);
  if (hints) return refuse(lang, null, hints);
  return refuse(lang, null, [tx(lang, `Companies in the archive: ${daewoo.affiliates.length}. Name one, or give a year.`, `아카이브의 계열사 ${daewoo.affiliates.length}곳 중 하나의 이름이나 연도를 넣어 주세요.`)]);
}

/** A company name without its trailing bracket: "Daewoo Shipbuilding & Marine Engineering (DSME)" → "Daewoo Shipbuilding & Marine Engineering". */
const bare = (name: string) => name.replace(/\s*\(.*\)\s*$/, '');

/** Spellings of a group name a visitor might type: "Hanwha Group" → "hanwha group", "hanwha"; "제너럴모터스(GM)" → "제너럴모터스", "gm". */
function groupSpellings(name: string): string[] {
  const out = new Set<string>();
  for (const m of name.matchAll(/\(([^)]*)\)/g)) out.add(m[1]!.trim());
  const base = name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  out.add(base);
  out.add(base.replace(/\s*(group|그룹)$/i, '').trim());
  return [...out].map((s) => s.toLowerCase()).filter((s) => s.length >= 2);
}

/** Latin spellings match as whole words ("kg", not inside "background"); Hangul ones as written. */
function mentions(q: string, spelling: string): boolean {
  if (!/^[a-z0-9 &.-]+$/.test(spelling)) return q.includes(spelling);
  const esc = spelling.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`).test(q);
}

/**
 * The question names a group, not one of the archive's companies. Instead of a bare refusal, point
 * to the companies the records themselves connect to that group (successor records), or, for the
 * Daewoo Group itself, to a few of its companies. Still a refusal: nothing here is a cited claim.
 */
function groupHints(raw: string, lang: Lang): string[] | null {
  const q = raw.toLowerCase();
  const hits = daewoo.affiliates.filter((a) => {
    const g = a.successor?.group;
    return !!g && [g.en, g.ko].some((n) => groupSpellings(n).some((s) => mentions(q, s)));
  });
  if (hits.length) {
    const names = hits.map((a) => {
      const now = bare(L(a.successor!.name, lang));
      const then = bare(L(a.name, lang));
      return now === then ? now : tx(lang, `${now} (formerly ${then})`, `${now} (옛 ${then})`);
    });
    return [
      tx(
        lang,
        `That is a group, not one of the archive's companies. The records connect it to: ${names.join(', ')}. Ask about one of them by name.`,
        `그룹 이름이라 아카이브의 계열사가 아닙니다. 기록에서 그 그룹으로 이어진 회사: ${names.join(', ')}. 이 이름으로 물어보세요.`,
      ),
    ];
  }
  const own = [...groupSpellings(daewoo.name.en), ...groupSpellings(daewoo.name.ko)];
  if (own.some((s) => mentions(q, s))) {
    const examples = daewoo.affiliates.filter((a) => a.successor?.current).slice(0, 3).map((a) => bare(L(a.name, lang)));
    return [
      tx(
        lang,
        `The archive records the group through its ${daewoo.affiliates.length} companies. Ask about one of them, for example: ${examples.join(', ')}.`,
        `아카이브는 그룹을 계열사 ${daewoo.affiliates.length}곳으로 나눠 기록합니다. 그중 하나로 물어보세요. 예: ${examples.join(', ')}.`,
      ),
    ];
  }
  return null;
}
