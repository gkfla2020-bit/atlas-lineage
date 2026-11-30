/**
 * Resolves the raw group file (citations by source ID) into the form every view uses.
 * Mockup scope: Daewoo only, imported statically so the page works on a static host.
 */
import raw from '@/data/groups/daewoo.json';
import type {
  Citation,
  LineageGroup,
  RawLineageGroup,
  SourceArticle,
  SourceRecord,
  TimelineEvent,
  Lang,
  Localized,
} from '@/lib/types';
import type { CitationView, EvidenceStatus, VerificationRecord } from './archive-types';
import { earliestKey, parsePartialDate } from '@/lib/lineage/dates';

const group = raw as unknown as RawLineageGroup;
const registry = new Map<string, SourceRecord>(group.sources.map((s) => [s.id, s]));

function dayNumber(date: string): number | null {
  const p = parsePartialDate(date);
  if (!p) return null;
  return Date.UTC(p.year, (p.month ?? 1) - 1, p.day ?? 1) / 86_400_000;
}

export function resolveCitation(c: Citation, claimDate: string | null): SourceArticle {
  const rec = registry.get(c.source);
  if (!rec) throw new Error(`Unknown source ${c.source}`);
  let kind: SourceArticle['kind'] = 'retrospective';
  if (claimDate) {
    const a = dayNumber(claimDate);
    const b = dayNumber(rec.publishedAt);
    if (a !== null && b !== null && b - a <= 365) kind = 'contemporary';
  }
  return {
    ...rec,
    excerpt: c.excerpt ?? null,
    wireSummary: c.wireSummary ?? null,
    editorNote: c.editorNote ?? null,
    kind,
  };
}

function resolveGroup(g: RawLineageGroup): LineageGroup {
  const r = (c: Citation, d: string | null) => resolveCitation(c, d);
  return {
    ...g,
    eraEvidence: Object.fromEntries(
      Object.entries(g.eraEvidence).map(([k, v]) => [k, (v ?? []).map((c) => r(c, null))]),
    ),
    founder: g.founder ? { ...g.founder, evidence: g.founder.evidence.map((c) => r(c, null)) } : null,
    chairman: g.chairman
      ? { ...g.chairman, evidence: g.chairman.evidence.map((c) => r(c, null)) }
      : null,
    affiliates: g.affiliates.map((a) => ({
      ...a,
      membershipEvidence: a.membershipEvidence.map((c) => r(c, '1999-08-26')),
      successor: a.successor
        ? { ...a.successor, evidence: a.successor.evidence.map((c) => r(c, a.successor!.asOf)) }
        : null,
    })),
    events: g.events.map((e) => ({
      ...e,
      sourceArticle: r(e.sourceArticle, e.date),
      additionalSources: e.additionalSources.map((c) => r(c, e.date)),
    })),
  } as LineageGroup;
}

export const daewoo: LineageGroup = resolveGroup(group);

/**
 * "matched" only when the verification record says the excerpt was found ("일치"); a record
 * with any other result is "unmatched"; no record is "none". The records are passed in, so a
 * missing data/verification/sources.json means no records and every source is "none".
 */
export function verificationFor(sourceId: string, records: readonly VerificationRecord[] = []): EvidenceStatus {
  const r = records.find((x) => x.id === sourceId);
  if (!r) return 'none';
  return r.excerptCheck === '일치' ? 'matched' : 'unmatched';
}

/**
 * The event's citations as a derived view: sourceArticle first, then additionalSources, in
 * stored order. Nothing is stored in the data file for it.
 * shortcut: reads this repository's shape only; revisit when a second group file exists.
 */
export function citationsOf(
  e: Pick<TimelineEvent, 'sourceArticle' | 'additionalSources'>,
  records: readonly VerificationRecord[] = [],
): CitationView[] {
  return [e.sourceArticle, ...e.additionalSources].map((s) => ({
    doc_id: s.id,
    url: s.url,
    // A wire story is the wire service's article: never an excerpt, only our own sentence.
    excerpt: s.wire ? null : s.excerpt,
    wireSummary: s.wireSummary,
    status: verificationFor(s.id, records),
  }));
}
/** Events in chronological order; the 1-based index is the "event number" used everywhere. */
export const events = [...daewoo.events].sort(
  (a, b) => earliestKey(parsePartialDate(a.date)!) - earliestKey(parsePartialDate(b.date)!),
);
export const eventNo = new Map(events.map((e, i) => [e.id, i + 1]));
export const eventById = new Map(events.map((e) => [e.id, e]));
export const affiliateById = new Map(daewoo.affiliates.map((a) => [a.id, a]));

export function L(text: Localized | null | undefined, lang: Lang): string {
  if (!text) return '';
  return (text as unknown as Record<string, string>)[lang] ?? text.en;
}

export function publisherLabel(s: SourceRecord, lang: Lang): string {
  const ko = lang === 'ko';
  if (s.wire === 'yonhap') return ko ? '연합뉴스 (서울경제 게재)' : 'Yonhap News Agency via Seoul Economic Daily';
  if (s.via === 'naver-news') return ko ? '서울경제 (네이버뉴스 사본)' : 'Seoul Economic Daily via Naver News';
  if (s.lang === 'en') return ko ? '서울경제 영문판' : 'Seoul Economic Daily (English edition)';
  return ko ? '서울경제' : 'Seoul Economic Daily';
}

/** Source documents keep the Korean publisher label (repo.ts); this gives the label in the screen language (#103). */
const PUBLISHER_EN = new Map(
  ([{ wire: 'yonhap' }, { via: 'naver-news' }, { lang: 'en' }, {}] as unknown as SourceRecord[]).map((x) => [publisherLabel(x, 'ko'), publisherLabel(x, 'en')] as const),
);
export function publisherIn(publisher: string, lang: Lang): string {
  return lang === 'ko' ? publisher : (PUBLISHER_EN.get(publisher) ?? publisher);
}
export function bylineLabel(s: SourceRecord, lang: Lang): string {
  if (s.byline) return s.byline;
  return lang === 'ko' ? '기자명 표기 없음' : 'No byline on page';
}

/** Short tag for terminal lines, e.g. "SED 김형기 기자 1999-05-03". */
export function shortSource(s: SourceRecord, lang: Lang): string {
  const pub =
    s.wire === 'yonhap' ? (lang === 'ko' ? '연합(서울경제)' : 'Yonhap/SED') : s.via ? 'SED/Naver' : s.lang === 'en' ? 'SED-EN' : 'SED';
  return `${pub} ${s.byline ?? ''} ${s.publishedAt}`.replace(/\s+/g, ' ').trim();
}
