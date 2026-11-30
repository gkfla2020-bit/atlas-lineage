import type { ArchiveRepo } from '@/lib/archive/repo';
import type { ArchiveEvent, SourceDoc } from '@/lib/archive/archive-types';
import { isQuotable } from '@/lib/terminal/reading';

/**
 * A floor room inside a building (VER 3): one floor is one recorded event of the company, and the room
 * holds only that event's sources. The desk shows one source with every excerpt the event cites from it;
 * the cabinet holds the event's other sources; each door leads to another company the same event names.
 */

export interface RoomDocument {
  doc: SourceDoc;
  /** Excerpts the event cites from this document, verbatim; empty when the outlet may not be quoted. */
  quotes: string[];
  /** Index of the first reference to this document in event.sources (for the source viewer). */
  refIndex: number;
}

export interface Room {
  event: ArchiveEvent;
  /** 1-based floor number: the event's place in the company's events, oldest first. */
  floor: number;
  floors: number;
  documents: RoomDocument[];
  /** Other companies of this event that the archive draws as paths. */
  doors: string[];
}

export function floorsOf(companyKey: string, eventIds: string[], repo: ArchiveRepo): ArchiveEvent[] {
  return eventIds.map((id) => repo.publicEvent(id)).filter((event): event is ArchiveEvent => event !== null && event.company_ids.includes(companyKey)).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

export function roomFor(companyKey: string, eventId: string, eventIds: string[], pathKeys: string[], repo: ArchiveRepo): Room | null {
  const floors = floorsOf(companyKey, eventIds, repo);
  const index = floors.findIndex((event) => event.id === eventId);
  if (index < 0) return null;
  const event = floors[index]!;
  const byDoc = new Map<string, RoomDocument>();
  event.sources.forEach((ref, refIndex) => {
    const doc = repo.source(ref.doc_id);
    if (!doc) return;
    const entry = byDoc.get(doc.doc_id) ?? { doc, quotes: [], refIndex };
    if (ref.quote && isQuotable(doc) && !entry.quotes.includes(ref.quote)) entry.quotes.push(ref.quote);
    byDoc.set(doc.doc_id, entry);
  });
  const keys = new Set(pathKeys);
  return {
    event,
    floor: index + 1,
    floors: floors.length,
    documents: [...byDoc.values()],
    doors: event.company_ids.filter((id) => id !== companyKey && keys.has(id)),
  };
}
