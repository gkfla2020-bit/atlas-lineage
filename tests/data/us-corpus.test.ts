import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validateGlobal } from '@/scripts/validate-data';

const corpus = JSON.parse(readFileSync(resolve(__dirname, '../../data/global/us-corpus.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(corpus));
const rules = (c: unknown) => validateGlobal(c as never).issues.map((i) => i.rule);

const APPROVED = {
  thrived: ['AAPL', 'MSFT', 'AMZN', 'BRK-B', 'WMT'],
  failed: ['Enron Corp.', 'WorldCom, Inc.', 'Lehman Brothers Holdings Inc.', 'Blockbuster Inc.', 'Eastman Kodak Company'],
};
const CH11_YEAR: Record<string, number> = { 'us-enron': 2001, 'us-worldcom': 2002, 'us-lehman': 2008, 'us-blockbuster': 2010, 'us-kodak': 2012 };

describe('US comparison corpus (SEC EDGAR)', () => {
  it('passes validation with the approved 10 companies, 5 per cohort', () => {
    expect(rules(corpus)).toEqual([]);
    const thrived = corpus.companies.filter((c: { cohort: string }) => c.cohort === 'thrived');
    const failed = corpus.companies.filter((c: { cohort: string }) => c.cohort === 'failed');
    expect(thrived.map((c: { ticker: string }) => c.ticker)).toEqual(APPROVED.thrived);
    expect(failed.map((c: { name: string }) => c.name)).toEqual(APPROVED.failed);
  });

  it('CIKs match the approved list', () => {
    const cik = Object.fromEntries(corpus.companies.map((c: { ticker: string | null; name: string; cik: string }) => [c.ticker ?? c.name, c.cik]));
    expect(cik).toMatchObject({ AAPL: '0000320193', MSFT: '0000789019', AMZN: '0001018724', 'BRK-B': '0001067983', WMT: '0000104169' });
  });

  it('every failed company has its Chapter 11 petition on file in the approved year', () => {
    for (const [id, year] of Object.entries(CH11_YEAR)) {
      const c = corpus.companies.find((x: { id: string }) => x.id === id);
      const ch11 = c.events.find((e: { type: string }) => e.type === 'chapter11');
      expect(ch11, id).toBeTruthy();
      expect(Number(ch11.date.slice(0, 4)), id).toBe(year);
      expect(ch11.sources[0].quote, id).toMatch(/chapter 11|voluntary petition/i);
    }
  });

  it('SEC filings are official records: every quote is at most 30 English words (2026-11-25)', () => {
    for (const s of corpus.sources) expect(s.quote.trim().split(/\s+/).length, s.doc_id).toBeLessThanOrEqual(30);
    const c = clone();
    c.sources[0].quote = `${c.sources[0].quote} ${'word '.repeat(31)}`.trim();
    expect(rules(c)).toContain('quote-over-30-words');
  });
  it('every quote is at most 200 characters and its hash is sha256(NFC(quote))', () => {
    for (const s of corpus.sources) {
      expect([...s.quote].length).toBeLessThanOrEqual(200);
      expect(s.quote_hash).toBe(createHash('sha256').update(s.quote.normalize('NFC')).digest('hex'));
      expect(s.url).toMatch(/^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\//);
    }
  });

  it('Blockbuster 1998 baseline is the Viacom FY1998 report and counts as one owner change', () => {
    const b = corpus.companies.find((x: { id: string }) => x.id === 'us-blockbuster');
    const base = b.events[0];
    expect(base.owner_change).toBe(true);
    const doc = corpus.sources.find((s: { doc_id: string }) => s.doc_id === base.sources[0].doc_id);
    expect(doc.publisher).toBe('Viacom Inc.');
    expect(doc.period).toBe('1998-12-31');
  });

  it('broken data fails: missing quote hash, FY1999 baseline, no Chapter 11, wrong owner count', () => {
    const c = clone();
    c.sources[0].quote_hash = '0'.repeat(64);
    const apple = c.companies[0];
    const doc = c.sources.find((s: { doc_id: string }) => s.doc_id === apple.events[0].sources[0].doc_id);
    doc.period = '1999-09-25';
    const enron = c.companies.find((x: { id: string }) => x.id === 'us-enron');
    enron.events = enron.events.filter((e: { type: string }) => e.type !== 'chapter11');
    enron.gaps = [];
    c.companies.find((x: { id: string }) => x.id === 'us-kodak').owner_changes = 7;
    c.sources[1].verified = false;
    expect(rules(c)).toEqual(
      expect.arrayContaining(['quote-hash-mismatch', 'no-fy1998-annual-report', 'failed-without-chapter11-or-gap', 'owner-count-mismatch', 'quote-not-found-in-filing']),
    );
  });
});
