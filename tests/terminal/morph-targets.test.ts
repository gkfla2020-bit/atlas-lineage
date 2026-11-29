import { describe, expect, it } from 'vitest';
import { pickTargets, type Rect } from '@/lib/terminal/morph';

const r = (x: number): Rect => ({ x, y: 0, w: 10, h: 10 });

describe('pickTargets', () => {
  it('uses the first group that has any landing spot', () => {
    expect(pickTargets([[], [r(1)], [r(2)]])).toEqual([r(1)]);
  });
  it('prefers the arrival names over the explorer', () => {
    expect(pickTargets([[r(9)], [r(1)]])).toEqual([r(9)]);
  });
  it('returns nothing when no group has a spot', () => {
    expect(pickTargets([[], []])).toEqual([]);
  });
});
