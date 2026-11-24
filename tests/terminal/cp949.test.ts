import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { cp949TableSize, cp949Width, sanitizeForGrid } from '@/lib/text/cp949';
import { displayWidth, wrapToWidth } from '@/lib/text/width';

describe('CP949 width', () => {
  it('full-width 2, half-width 1', () => {
    expect(cp949Width('가')).toBe(2);
    expect(cp949Width('A')).toBe(1);
    expect(cp949Width(' ')).toBe(1);
    expect(cp949Width('大')).toBe(2); // KS X 1001 한자
    expect(cp949Width('똠')).toBe(2); // KS X 1001 2,350자 밖, CP949 확장 완성형에는 있음
    expect(cp949Width('㈜')).toBe(2);
  });
  it('rejects what CP949 cannot encode (conjoining jamo, emoji)', () => {
    expect(cp949Width('\u1100')).toBe(-1);
    expect(cp949Width('😀')).toBe(-1);
    expect(sanitizeForGrid('\u1100\u1161')).toBe('가'); // NFC로 완성형이 되면 받는다
    expect(sanitizeForGrid('\u1100')).toBe('?');
    expect(sanitizeForGrid('A😀B')).toBe('A?B');
  });
  it('normalizes NFD Hangul to NFC before measuring', () => {
    const nfd = '한'.normalize('NFD');
    expect([...nfd].length).toBe(3);
    expect(sanitizeForGrid(nfd)).toBe('한');
    expect(displayWidth(sanitizeForGrid(nfd))).toBe(2);
  });
  it('table covers all 11,172 modern Hangul syllables', () => {
    let n = 0;
    for (let cp = 0xac00; cp <= 0xd7a3; cp++) if (cp949Width(String.fromCodePoint(cp)) === 2) n++;
    expect(n).toBe(11172);
    expect(cp949TableSize()).toBeGreaterThan(17000);
  });
  it('property: every wrapped line fits the requested width', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 200 }), fc.integer({ min: 2, max: 100 }), (s, w) => {
        for (const line of wrapToWidth(sanitizeForGrid(s).replace(/[\r\b]/g, ''), w)) expect(displayWidth(line)).toBeLessThanOrEqual(w);
      }),
      { numRuns: 300 },
    );
  });
});
