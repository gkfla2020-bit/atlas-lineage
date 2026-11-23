import { describe, expect, it } from 'vitest';
import { charsDue, MAX_FRAME_MS, readSpeed, SPEED_KEY, writeSpeed } from '@/lib/terminal/stream';
import { CPS } from '@/lib/terminal/session';
import { displayWidth } from '@/lib/text/width';
import { stripAnsi } from '@/lib/terminal/ansi';
import { run } from './helpers';

describe('charsDue (2400 bps = 240 chars/s)', () => {
  it('one second of 60 fps frames sends exactly 240 characters', () => {
    let carry = 0;
    let sent = 0;
    for (let i = 0; i < 60; i++) {
      const d = charsDue(1000 / 60, CPS, carry);
      sent += d.n;
      carry = d.carry;
    }
    expect(sent).toBe(240);
  });
  it('carries fractions instead of dropping them', () => {
    const a = charsDue(3, 240, 0); // 0.72자
    expect(a.n).toBe(0);
    const b = charsDue(3, 240, a.carry); // 1.44자
    expect(b.n).toBe(1);
  });
  it('clamps long frames and bad input', () => {
    expect(charsDue(10_000, 240).n).toBe(Math.floor((MAX_FRAME_MS * 240) / 1000));
    expect(charsDue(-5, 240).n).toBe(0);
    expect(charsDue(Number.NaN, 240).n).toBe(0);
  });
});

describe('remembered speed', () => {
  const store = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
  };
  it('first visit defaults to 2400 bps; FAST is remembered', () => {
    const s = store();
    expect(readSpeed(s)).toBe('2400');
    writeSpeed(s, 'fast');
    expect(s.m.get(SPEED_KEY)).toBe('fast');
    expect(readSpeed(s)).toBe('fast');
  });
  it('broken storage falls back to 2400', () => {
    const bad = { getItem: () => { throw new Error('denied'); } };
    expect(readSpeed(bad)).toBe('2400');
    expect(readSpeed(null)).toBe('2400');
  });
});

describe('TRACE 37 table fits 80 columns in both languages', () => {
  it.each(['ko', 'en'] as const)('%s', (lang) => {
    for (const l of run('TRACE 37', { lang }).result.text.split('\n')) expect(displayWidth(stripAnsi(l))).toBeLessThanOrEqual(79);
  });
});
