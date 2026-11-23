import { describe, expect, it } from 'vitest';
import { MORPH, assignTargets, curtain, frame, mixColor } from '@/lib/terminal/morph';

const p = { sx: 100, sy: 200, tx: 900, ty: 50, ch: '대', delay: 0 };

describe('TO 2026 morph timing', () => {
  it('whole transition ends under 4 seconds (reduced motion under 0.5 s)', () => {
    expect(MORPH.fadeEnd).toBeLessThan(4000);
    expect(MORPH.reduced).toBeLessThanOrEqual(500);
  });
  it('a glyph starts at its grid cell as text and ends on its node as a cyan dot', () => {
    const a = frame(p, 0, 12);
    expect([a.x, a.y, a.text, a.mix]).toEqual([100, 200, true, 0]);
    const b = frame(p, MORPH.travelEnd, 12);
    expect(b.x).toBeCloseTo(900);
    expect(b.y).toBeCloseTo(50);
    expect(b.mix).toBe(1);
    expect(b.text).toBe(false);
    expect(frame(p, MORPH.fadeEnd, 12).alpha).toBe(0);
  });
  it('travel progress never goes backwards; late starters still arrive on time', () => {
    for (const delay of [0, 0.5, 1]) {
      let last = -1;
      for (let t = MORPH.dissolve; t <= MORPH.travelEnd; t += 50) {
        const m = frame({ ...p, delay }, t, 12).mix;
        expect(m).toBeGreaterThanOrEqual(last);
        last = m;
      }
      expect(last).toBe(1);
    }
  });
  it('curtain is opaque at the start and gone when the dots arrive', () => {
    expect(curtain(0)).toBe(1);
    expect(curtain(MORPH.travelEnd)).toBe(0);
  });
  it('targets are spread over the node boxes, deterministic; falls back to a point', () => {
    const boxes = [{ x: 0, y: 0, w: 100, h: 20 }, { x: 500, y: 300, w: 80, h: 20 }];
    const a = assignTargets(50, boxes, { x: 1, y: 1 });
    expect(a).toEqual(assignTargets(50, boxes, { x: 1, y: 1 }));
    expect(a.every((pt, i) => { const b = boxes[i % 2]!; return pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h; })).toBe(true);
    const f = assignTargets(3, [], { x: 400, y: 300 });
    expect(f.every((pt) => Math.abs(pt.x - 400) <= 20 && Math.abs(pt.y - 300) <= 20)).toBe(true);
  });
  it('colour mix goes from amber to cyan', () => {
    expect(mixColor([255, 180, 58], [62, 232, 255], 0)).toBe('rgb(255,180,58)');
    expect(mixColor([255, 180, 58], [62, 232, 255], 1)).toBe('rgb(62,232,255)');
  });
});
