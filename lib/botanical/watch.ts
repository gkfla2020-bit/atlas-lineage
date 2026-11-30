import type { Lang } from '@/lib/types';
import type { ArchiveRepo } from '@/lib/archive/repo';
import { publisherIn } from '@/lib/archive/load';
import { parsePartialDate } from '@/lib/lineage/dates';

/**
 * Watch: the time-machine city plays 1998 to 2026 as eleven chapters, one recorded event each
 * (docs/design/narrative/cinematic-plan.md, section 4). A chapter card shows only the record:
 * date, event title and where it was reported. No sentence is written for the card.
 * The last chapter is the arrival at 2026 (every building moves to the group it belongs to now).
 */
export const WATCH_EVENT_IDS = [
  'evt-1998-peak',
  'evt-1998-12-08-restructuring-plan',
  'evt-1999-06-big-deal-collapse',
  'evt-1999-08-26-workout',
  'evt-2000-04-group-dissolved',
  'evt-2000-06-27-heavy-split',
  'evt-2002-04-30-gm-sale',
  'evt-2010-08-30-posco-contract',
  'evt-2016-04-07-mirae-closing',
  'evt-2023-05-23-hanwha-ocean',
  'evt-2026-01-01-hd-construction-equipment',
] as const;

export interface WatchCard {
  eventId: string;
  year: number;
  /** As recorded: `2000-04` stays `2000-04`, never padded to a day. */
  date: string;
  title: string;
  /** The event's own type, used to pick a label. */
  type: string;
  /** The event's source (one written at the time when there is one), or null when it cites none. Other outlets: title and publisher only. */
  source: { publisher: string; publishedAt: string; title: string } | null;
  /** The source was published more than a year after the event (same rule as `SourceArticle.kind`). */
  retrospective: boolean;
  /** A company path that took part in the event, to select its building. */
  companyIds: string[];
}

const dayNumber = (date: string): number | null => {
  const p = parsePartialDate(date);
  return p ? Date.UTC(p.year, (p.month ?? 1) - 1, p.day ?? 1) / 86_400_000 : null;
};
const isContemporary = (eventDate: string, publishedAt: string) => {
  const a = dayNumber(eventDate);
  const b = dayNumber(publishedAt);
  return a !== null && b !== null && b - a <= 365;
};

export function watchCards(lang: Lang, repo: ArchiveRepo): WatchCard[] {
  const cards: WatchCard[] = [];
  for (const id of WATCH_EVENT_IDS) {
    const event = repo.publicEvent(id);
    if (!event) continue;
    // Prefer a source written at the time; fall back to the first one, marked as retrospective.
    const docs = event.sources.map((ref) => repo.source(ref.doc_id)).filter((d): d is NonNullable<typeof d> => d !== null);
    const doc = docs.find((d) => isContemporary(String(event.date), d.published_at)) ?? docs[0] ?? null;
    cards.push({
      eventId: event.id,
      year: Number(String(event.date).slice(0, 4)),
      date: String(event.date),
      title: lang === 'ko' ? event.title.ko : (event.title.en ?? event.title.ko),
      type: event.type,
      source: doc ? { publisher: publisherIn(doc.publisher, lang), publishedAt: doc.published_at, title: doc.title } : null,
      retrospective: doc ? !isContemporary(String(event.date), doc.published_at) : false,
      companyIds: event.company_ids,
    });
  }
  return cards;
}
