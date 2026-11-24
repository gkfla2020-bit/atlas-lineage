import { describe, expect, it } from 'vitest';
import { displayWidth, gridCharWidth, padEndToWidth, truncateToWidth, wrapToWidth } from '@/lib/text/width';

describe('displayWidth (Unicode rule, unchanged by the CP949 merge)', () => {
  it.each([
    ['', 0],
    ['abc', 3],
    ['한글', 4],
    ['A한B', 4],
    ['대우Daewoo', 10],
    ['\uff21', 2], // full-width Latin letter
    ['㈜', 2],
    ['大', 2],
    ['e\u0301', 1], // combining accent takes no column
    ['\u1161', 0], // conjoining Hangul medial vowel
    ['a\u2060b', 2], // word joiner
    ['·', 1],
    ['…', 1],
    ['😀', 2],
  ])('%j is %i columns', (text, width) => {
    expect(displayWidth(text)).toBe(width);
  });

  it('padEndToWidth, truncateToWidth and wrapToWidth still count Hangul as 2', () => {
    expect(padEndToWidth('한', 4)).toBe('한  ');
    expect(truncateToWidth('대우조선해양', 7)).toBe('대우조…');
    for (const line of wrapToWidth('대우조선해양 Daewoo 계열사 37곳 · 정리', 10)) expect(displayWidth(line)).toBeLessThanOrEqual(10);
  });
});

describe('gridCharWidth (CP949 rule of the 80x25 grid)', () => {
  it.each([
    ['', 0],
    ['A', 1],
    [' ', 1],
    ['가', 2],
    ['大', 2],
    ['·', 2], // CP949 two-byte symbol
    ['…', 2],
    ['é', 1], // not in CP949, drawn as ?
    ['😀', 1],
    ['\u0301', 1],
    ['\u200b', 0],
    ['\u2060', 0],
    ['\n', 0],
  ])('%j is %i columns', (ch, width) => {
    expect(gridCharWidth(ch)).toBe(width);
  });
});
