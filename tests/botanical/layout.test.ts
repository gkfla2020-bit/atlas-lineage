import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { layoutBotanical, yearToY } from '@/lib/botanical/layout';
import { buildBotanicalModel } from '@/lib/botanical/model';

describe('Botanical Lineage deterministic layout', () => {
  const model = buildBotanicalModel('en', PublicRepo);
  const desktop = layoutBotanical(model, 'desktop');
  const mobile = layoutBotanical(model, 'mobile');

  it('lays out every path and event in both viewports', () => {
    expect(desktop.paths).toHaveLength(18);
    expect(desktop.events).toHaveLength(87);
    expect(mobile.paths).toHaveLength(18);
    expect(mobile.events).toHaveLength(87);
  });

  it('assigns unique, increasing x positions inside the canvas', () => {
    for (const layout of [desktop, mobile]) {
      const xs = layout.paths.map((path) => path.x);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
      expect(new Set(xs).size).toBe(18);
      expect(xs[0]).toBeGreaterThanOrEqual(0);
      expect(xs.at(-1)).toBeLessThanOrEqual(layout.dimensions.width);
    }
  });

  it('keeps children rooted at their actual parent family', () => {
    const byKey = Object.fromEntries(desktop.paths.map((path) => [path.key, path]));
    expect(byKey['daewoo-international']!.familyX).toBe(byKey['daewoo-corp']!.x);
    expect(byKey['daewoo-enc']!.familyX).toBe(byKey['daewoo-corp']!.x);
    expect(byKey['daewoo-shipbuilding']!.familyX).toBe(byKey['daewoo-heavy']!.x);
    expect(byKey['daewoo-machinery']!.familyX).toBe(byKey['daewoo-heavy']!.x);
  });

  it('stops uncertain paths before 2026 while live paths reach the final stratum', () => {
    const byKey = Object.fromEntries(desktop.paths.map((path) => [path.key, path]));
    expect(byKey['daewoo-shipbuilding']!.stopY).toBeGreaterThan(yearToY(2026, 'desktop'));
    expect(byKey['daewoo-electronics']!.stopY).toBeLessThan(yearToY(2026, 'desktop'));
    expect(byKey['daewoo-corp']!.stopY).toBeLessThan(yearToY(2010, 'desktop'));
    expect(byKey['daewoo-telecom']!.stopY).toBeLessThan(yearToY(2020, 'desktop'));
  });

  it('puts pre-1998 evidence on the common root and later evidence on company paths', () => {
    const acquisition1978 = desktop.events.find((event) => event.id === 'evt-1978-okpo')!;
    expect(Math.abs(acquisition1978.points[0]!.x - desktop.dimensions.rootX)).toBeLessThanOrEqual(5);
    const hanwha2023 = desktop.events.find((event) => event.id === 'evt-2023-05-23-hanwha-ocean')!;
    const shipbuilding = desktop.paths.find((path) => path.key === 'daewoo-shipbuilding')!;
    expect(hanwha2023.points).toEqual([{ companyKey: 'daewoo-shipbuilding', x: shipbuilding.x, y: hanwha2023.y }]);
  });

  it('keeps every event point inside its viewport', () => {
    for (const layout of [desktop, mobile]) {
      for (const event of layout.events) {
        for (const point of event.points) {
          expect(point.x, event.id).toBeGreaterThanOrEqual(0);
          expect(point.x, event.id).toBeLessThanOrEqual(layout.dimensions.width);
          expect(point.y, event.id).toBeGreaterThanOrEqual(0);
          expect(point.y, event.id).toBeLessThanOrEqual(layout.dimensions.height);
        }
      }
    }
  });
});
