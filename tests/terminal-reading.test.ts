import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { printableQuote, readingFor } from '@/lib/terminal/reading';

describe('Terminal reading room', () => {
  it('opens the source a SOURCE command names, and ignores unknown ids', () => {
    expect(readingFor({ ran: 'SOURCE sed-10099961', effects: [] }, PublicRepo)).toEqual({ docId: 'sed-10099961', eventId: null });
    expect(readingFor({ ran: 'source   sed-10099961', effects: [] }, PublicRepo)?.docId).toBe('sed-10099961');
    expect(readingFor({ ran: 'SOURCE no-such-doc', effects: [] }, PublicRepo)).toBeNull();
    expect(readingFor({ ran: 'GO MAIN', effects: [] }, PublicRepo)).toBeNull();
  });

  it('opens the first source of an event shown on the microfilm', () => {
    const event = PublicRepo.publicEvent('evt-2023-05-23-hanwha-ocean')!;
    expect(readingFor({ ran: 'OPEN 1', effects: [{ type: 'microfilm', eventId: event.id }] }, PublicRepo)).toEqual({ docId: event.sources[0]!.doc_id, eventId: event.id });
  });

  it('prints an excerpt only for Seoul Economic Daily stories that are not wire copy, and SEC filings', () => {
    const sed = PublicRepo.source('sed-10099961')!;
    expect(printableQuote(sed)).toBe(sed.quote);
    for (const id of ['sed-10162736', 'sed-10444915', 'sed-10472690']) {
      const wire = PublicRepo.source(id);
      if (wire) expect(printableQuote(wire)).toBeNull();
    }
    const sec = PublicRepo.allSources().find((s) => s.doc_id.startsWith('sec-') && s.quote)!;
    expect(printableQuote(sec)).toBe(sec.quote);
  });
});
