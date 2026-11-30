import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { CITY, layoutCity, motifFor, routePoint, searchCity, shortLabel } from '@/lib/botanical/city';
import { buildBotanicalModel } from '@/lib/botanical/model';

describe('Archive city (version 2) layout', () => {
  const model = buildBotanicalModel('ko', PublicRepo);
  const city = layoutCity(model, PublicRepo);

  it('gives every path exactly one lot, in editorial order, inside the canvas', () => {
    expect(city.lots.map((lot) => lot.key)).toEqual(model.paths.map((path) => path.key));
    expect(new Set(city.lots.map((lot) => `${lot.col}:${lot.row}`)).size).toBe(model.paths.length);
    for (const lot of city.lots) {
      expect(lot.x - CITY.hw).toBeGreaterThanOrEqual(0);
      expect(lot.x + CITY.hw).toBeLessThanOrEqual(CITY.width);
      expect(lot.y - CITY.buildingHeight - CITY.selectedLift - 40).toBeGreaterThanOrEqual(0);
    }
    expect(city.root.y).toBeLessThanOrEqual(CITY.height - 20);
  });

  it('keeps lots that share a screen row far enough apart for their labels', () => {
    const byY = new Map<number, number[]>();
    for (const lot of city.lots) byY.set(lot.y, [...(byY.get(lot.y) ?? []), lot.x]);
    for (const xs of byY.values()) {
      const sorted = [...xs].sort((a, b) => a - b);
      for (let i = 1; i < sorted.length; i++) expect(sorted[i]! - sorted[i - 1]!).toBeGreaterThanOrEqual(2 * CITY.hw);
    }
  });

  it('keeps each name clear of its own building and of the building two rows ahead', () => {
    const bh = CITY.buildingHalfWidth * (CITY.hh / CITY.hw);
    const capHeight = 10;
    expect(CITY.labelOffset - capHeight).toBeGreaterThan(bh);
    expect(2 * CITY.hh - CITY.buildingHeight - bh).toBeGreaterThan(CITY.labelOffset + 2);
  });

  it('takes the illustration motif only from the industry word in the former name', () => {
    expect(motifFor('Daewoo Shipbuilding & Marine Engineering (DSME)')).toBe('ship');
    expect(motifFor('Daewoo Heavy Industries aviation division')).toBe('aero');
    expect(motifFor('Daewoo Motor Sales')).toBe('auto');
    expect(motifFor('Daewoo Securities')).toBe('finance');
    expect(motifFor('Daewoo Corporation')).toBe('trade');
    expect(city.lots.find((lot) => lot.key === 'daewoo-shipbuilding')!.motif).toBe('ship');
  });

  it('places events on the route by year, from the 1998 root to the 2026 lot', () => {
    const lot = city.lots.find((item) => item.key === 'daewoo-shipbuilding')!;
    expect(routePoint(city.root, lot, '1978')).toEqual({ x: city.root.x, y: city.root.y });
    const end = routePoint(city.root, lot, '2026-10-05');
    expect(end.x).toBeCloseTo(lot.x);
    expect(end.y).toBeCloseTo(lot.y);
    expect(routePoint(city.root, lot, '2015').y).toBeLessThan(routePoint(city.root, lot, '2000-06-27').y);
  });

  it('finds a path by current name, former name, alias prefix and list number', () => {
    expect(searchCity(model, PublicRepo, '한화오션')[0]?.key).toBe('daewoo-shipbuilding');
    expect(searchCity(model, PublicRepo, 'Hanwha')[0]?.key).toBe('daewoo-shipbuilding');
    expect(searchCity(model, PublicRepo, '대우조선')[0]?.key).toBe('daewoo-shipbuilding');
    expect(searchCity(model, PublicRepo, '#6').map((path) => path.key)).toEqual(['daewoo-shipbuilding']);
    expect(searchCity(model, PublicRepo, 'GM').some((path) => path.key === 'daewoo-motor')).toBe(true);
    expect(searchCity(model, PublicRepo, 'zzzz')).toEqual([]);
    expect(searchCity(model, PublicRepo, '  ')).toEqual([]);
  });

  it('shortens long labels by code point without breaking Hangul', () => {
    expect(shortLabel('한국항공우주산업(KAI)')).toBe('한국항공우주산업(KAI)');
    expect([...shortLabel('Korea Aerospace Industries (KAI)')].length).toBe(18);
  });
});
