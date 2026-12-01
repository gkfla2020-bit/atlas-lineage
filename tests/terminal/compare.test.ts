import { describe, expect, it } from 'vitest';
import { displayWidth } from '@/lib/text/width';
import { stripAnsi } from '@/lib/terminal/ansi';
import { compareLines, compareRecords } from '@/lib/terminal/compare';
import { eventById } from '@/lib/archive/load';
import { usCorpus } from '@/lib/archive/global';
import { run } from './helpers';

// Spec 06 task 4.1: requirement 5. COMPARE prints two archive records, verbatim, on every surface.
const flat = (lang: 'ko' | 'en') => compareLines(lang, 80).map(stripAnsi).join(' ').replace(/\s+/g, ' ');
const squash = (s: string) => s.replace(/\s+/g, ' ');

describe('COMPARE', () => {
  it('both quotes are the archive records, verbatim, with their character counts', () => {
    const r = compareRecords()!;
    expect(r.kr.quote).toBe(eventById.get('evt-1999-08-26-workout')!.sourceArticle.excerpt);
    expect(r.us.quote).toBe(usCorpus.sources.find((s) => s.doc_id === 'sec-1024401-000102440101500046')!.quote);
    for (const lang of ['ko', 'en'] as const) {
      const text = flat(lang);
      expect(text).toContain(squash(r.kr.quote));
      expect(text).toContain(squash(r.us.quote));
      expect(text).toContain(String(Array.from(r.kr.quote).length));
      expect(text).toContain(String(Array.from(r.us.quote).length));
      expect(text).toContain(r.kr.source.url);
    }
  });

  it('every line fits 80 columns', () => {
    for (const lang of ['ko', 'en'] as const)
      for (const l of compareLines(lang, 80)) expect(displayWidth(stripAnsi(l)), stripAnsi(l)).toBeLessThanOrEqual(80);
  });

  it('runs as a command and stays on the 80×25 screen (no web pop-up since 2026-12-01)', () => {
    const r = run('COMPARE', { lang: 'en' });
    expect(r.result.effects.map((e) => (e as { type: string }).type)).not.toContain('compare');
    expect(r.result.text).toContain('U.S. SEC FILING');
    expect(r.result.text).toContain('SEOUL ECONOMIC DAILY');
  });

  it('names the two records by event and year, never as collapses (design-copy-rules 2)', () => {
    expect(flat('en')).toContain('Enron, Chapter 11 (2001)');
    expect(flat('en')).toContain('Daewoo affiliates, workout (1999)');
    expect(flat('ko')).toContain('대우 계열사 워크아웃(1999)');
    for (const lang of ['ko', 'en'] as const) expect(flat(lang)).not.toMatch(/collapse|붕괴/i);
  });
});
