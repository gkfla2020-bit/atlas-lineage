import type { ArchiveRepo } from '@/lib/archive/repo';
import type { SourceDoc } from '@/lib/archive/archive-types';
import type { Effect } from './effects';

/**
 * The reading room beside the 1998 terminal (terminal VER 2): when a command calls up a source, the
 * source is laid out next to the screen like that day's paper. Isomorphic: decides what to show only.
 */

export interface Reading {
  docId: string;
  /** Set when the source came from an event (SOURCE of an event, or a microfilm effect). */
  eventId: string | null;
}

/** What the reading room should show after a command, or null to leave it as it is. */
export function readingFor(result: { ran: string; effects: Effect[] }, repo: ArchiveRepo): Reading | null {
  const source = /^\s*SOURCE\s+(\S+)/i.exec(result.ran);
  if (source) {
    const doc = repo.source(source[1]!);
    return doc ? { docId: doc.doc_id, eventId: null } : null;
  }
  for (const effect of result.effects) {
    if (effect.type !== 'microfilm') continue;
    const docId = repo.publicEvent(effect.eventId)?.sources[0]?.doc_id;
    if (docId && repo.source(docId)) return { docId, eventId: effect.eventId };
  }
  return null;
}

/**
 * The excerpt the reading room may print (journalism-grounding rule 1): only a Seoul Economic Daily
 * article that is not a wire story, or an SEC filing. Other outlets show title, date and link only.
 */
export function printableQuote(doc: SourceDoc): string | null {
  return doc.quote && isQuotable(doc) ? doc.quote : null;
}

/** Whether a document's outlet may be quoted on screen: non-wire Seoul Economic Daily stories and SEC filings. */
export function isQuotable(doc: SourceDoc): boolean {
  const sed = doc.doc_id.startsWith('sed-') || doc.doc_id.startsWith('en-');
  const sec = doc.doc_id.startsWith('sec-');
  const wire = /연합뉴스|yonhap/i.test(doc.publisher) || /연합뉴스|yonhap/i.test(doc.byline ?? '');
  return (sed && !wire) || sec;
}
