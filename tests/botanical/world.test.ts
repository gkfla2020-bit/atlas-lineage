import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { usCorpus } from '@/lib/archive/global';
import { buildBotanicalModel } from '@/lib/botanical/model';
import { ATLAS_GROUP_COUNT, CAMERAS, WORLD, labelSides, layoutWorld, outcomeOf, tweenViewBox } from '@/lib/botanical/world';

describe('Lineage world (version 4)', () => {
  const model = buildBotanicalModel('ko', PublicRepo);
  const world = layoutWorld(model, PublicRepo, 'ko');

  it('lays out one lot per ATLAS group and names only groups with a recorded Daewoo successor', () => {
    expect(world.korea.lots).toHaveLength(ATLAS_GROUP_COUNT);
    const withAtlas = new Set(PublicRepo.group.affiliates.flatMap((a) => (a.successor?.atlasGroupId ? [a.successor.atlasGroupId] : [])));
    expect(world.districts.map((d) => d.id).sort()).toEqual([...withAtlas].sort());
    expect(world.korea.lots.filter((lot) => lot.district).length).toBe(world.districts.length);
    expect(world.districts.find((d) => d.id === 'hanwha')!.companies.map((c) => c.key)).toEqual(['daewoo-shipbuilding']);
  });

  it('never puts an ended path or a record gap in a district', () => {
    const keys = world.districts.flatMap((d) => d.companies.map((c) => c.key));
    for (const key of keys) expect(['live', 'last']).toContain(model.paths.find((p) => p.key === key)!.state);
  });

  it('names each US outcome by the event that decides it', () => {
    const byId = Object.fromEntries(usCorpus.companies.map((c) => [c.id, outcomeOf(c)]));
    expect(byId['us-enron']).toMatchObject({ type: 'chapter11', date: '2001-12-02' });
    expect(byId['us-worldcom']).toMatchObject({ type: 'merger' });
    expect(byId['us-worldcom']!.date.startsWith('2006')).toBe(true);
    expect(byId['us-kodak']).toMatchObject({ type: 'emergence' });
    expect(byId['us-apple']).toMatchObject({ type: 'current_state' });
    expect(world.us.lots).toHaveLength(usCorpus.companies.length);
  });

  it('places district names so that none overlap, in Korean and in English', () => {
    const width = (t: string) => [...t].reduce((w, ch) => w + (/[\u3131-\uD79D]/.test(ch) ? 15 : 8.4), 0);
    for (const lang of ['ko', 'en'] as const) {
      const w = layoutWorld(buildBotanicalModel(lang, PublicRepo), PublicRepo, lang);
      const sides = labelSides(w.districts, width);
      const boxes = w.districts.map((d) => {
        const half = width(d.group) / 2 + 4;
        const y = sides.get(d.id) === 'above' ? d.y - 78 : d.y + 20;
        return { x0: d.x - half, x1: d.x + half, y0: y - 14, y1: y + 4 };
      });
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!, b = boxes[j]!;
        expect(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1, `${w.districts[i]!.group} / ${w.districts[j]!.group}`).toBe(false);
      }
    }
  });

  it('keeps every camera inside the world and tweens between them', () => {
    for (const [x, y, w, h] of Object.values(CAMERAS)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(WORLD.width);
      expect(y + h).toBeLessThanOrEqual(WORLD.height);
    }
    expect(tweenViewBox(CAMERAS.world, CAMERAS.korea, 0)).toEqual(CAMERAS.world);
    expect(tweenViewBox(CAMERAS.world, CAMERAS.korea, 1)).toEqual(CAMERAS.korea);
  });
});
