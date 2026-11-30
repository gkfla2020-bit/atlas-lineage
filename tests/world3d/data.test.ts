import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { usCorpus } from '@/lib/archive/global';
import { buildBotanicalModel } from '@/lib/botanical/model';
import { ATLAS_GROUP_COUNT } from '@/lib/botanical/world';
import { TerminalSession } from '@/lib/terminal/session';
import { GROUPS, PATHS, TOTALS, US, US_EVENTS, terminalCommand } from '@/lib/world3d/data';
import { detail, indexSections, search } from '@/components/atlas-2026/data/lineage';

const model = buildBotanicalModel('en');

// 2026-11-30: the 3D world (VER 5) reads the archive, so it cannot disagree with the other screens.
describe('3D world data', () => {
  it('has the same paths, states and totals as the 2026 model', () => {
    expect(PATHS.map((p) => p.id)).toEqual(model.paths.map((p) => p.key));
    const n = (s: string) => PATHS.filter((p) => p.state === s).length;
    expect([n('still'), n('last'), n('ended'), n('gap')]).toEqual([model.counts.live, model.counts.last, model.counts.ended, model.counts.gap]);
    expect(TOTALS).toMatchObject({ paths: model.paths.length, events: model.events.length, sources: model.sourceCount, atlasGroups: ATLAS_GROUP_COUNT, us: usCorpus.companies.length });
  });
  it('names a group only when a recorded successor sits in it, one path per lit tower', () => {
    expect(GROUPS.length).toBe(TOTALS.named);
    for (const g of GROUPS) expect(PATHS.filter((p) => p.group === g.id).length).toBeGreaterThan(0);
    for (const p of PATHS) if (p.group) expect(p.state === 'still' || p.state === 'last').toBe(true);
    // the engine gives the named groups the first slots in alphabetical order
    expect(GROUPS.map((g) => g.en)).toEqual([...GROUPS.map((g) => g.en)].sort((a, b) => a.localeCompare(b)));
  });
  it('every event in a panel opens a public event in the microfilm reader', () => {
    for (const p of PATHS) {
      expect(p.events.length).toBeGreaterThan(0);
      for (const e of p.events) expect(PublicRepo.publicEvent(e.eventId)).not.toBeNull();
    }
    const d = detail('daewoo-shipbuilding', 'en');
    expect(d.title).toBe('Hanwha Ocean');
    expect(d.events.every((e: { eventId: string }) => !!e.eventId)).toBe(true);
    expect(JSON.stringify(d)).not.toMatch(/YYYY|placeholder/i);
  });
  it('U.S. companies carry their deciding filed event and filing links', () => {
    expect(US.map((u) => u.id)).toEqual(usCorpus.companies.map((c) => c.id));
    expect(US_EVENTS['us-enron']!.en).toBe('Filed for Chapter 11');
    expect(US.find((u) => u.id === 'us-enron')!.date).toBe('2001-12-02');
    for (const u of US) expect(u.filings.length).toBeGreaterThan(0);
  });
  it('"Read it in the 1998 terminal" runs a command the terminal answers', () => {
    for (const id of ['chamber', 'daewoo-shipbuilding', 'daewoo-telecom', 'us-enron']) {
      for (const lang of ['en', 'ko'] as const) {
        const s = new TerminalSession({ repo: PublicRepo, lang, now: () => 1_795_000_000_000 });
        s.prompt();
        const r = s.run(terminalCommand(id, lang)) as { text: string };
        expect(r.text).toMatch(/ARTICLES ::|기사 ::/);
      }
    }
  });
  it('search and the keyboard index reach every path and U.S. company', () => {
    expect(search('Hanwha', 'en')[0]?.id).toBe('daewoo-shipbuilding');
    expect(search('대우조선', 'ko')[0]?.id).toBe('daewoo-shipbuilding');
    const ids = indexSections('en').flatMap((s) => s.items.map((i: { id: string }) => i.id));
    expect(new Set(ids)).toEqual(new Set([...PATHS.map((p) => p.id), ...US.map((u) => u.id)]));
  });
  it('the record log prints the sources of each event: archive ids with a publisher and a date, no headlines', () => {
    for (const p of PATHS) {
      for (const e of p.events) {
        expect(e.sources).toHaveLength(e.sourceCount);
        for (const x of e.sources) {
          expect(PublicRepo.source(x.id)).not.toBeNull();
          expect(x.date).toMatch(/^\d{4}/);
          expect(x.publisher.en && x.publisher.ko).toBeTruthy();
        }
      }
    }
  });
});
