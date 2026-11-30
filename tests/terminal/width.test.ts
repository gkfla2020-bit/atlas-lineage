/**
 * 글자 폭 두 규칙. 부국장님 브랜치(handoff/seunghow-1124)의 시험을 2026-11-25 병합 때 이 엔진에 맞췄다.
 * - 이 엔진의 displayWidth·charWidth는 80×25 화면의 CP949 규칙이다(그 브랜치의 gridCharWidth와 같다).
 *   그 브랜치는 displayWidth를 유니코드 규칙으로 두었지만, 여기서 그렇게 하면 SSH·telnet·웹 화면의
 *   칸 정렬이 깨진다(·, … 같은 CP949 2칸 기호).
 * - 유니코드 규칙은 unicodeWidth로 남아 있다(비교용).
 */
import { describe, expect, it } from 'vitest';
import { charWidth, displayWidth, padEndToWidth, truncateToWidth, unicodeWidth, wrapToWidth } from '@/lib/text/width';

const unicodeString = (s: string) => [...s].reduce((n, ch) => n + unicodeWidth(ch), 0);

describe('displayWidth (CP949 rule of the 80x25 grid)', () => {
  it.each([
    ['', 0],
    ['abc', 3],
    ['한글', 4],
    ['A한B', 4],
    ['대우Daewoo', 10],
    ['\uff21', 2], // full-width Latin letter, in KS X 1001
    ['㈜', 2],
    ['大', 2],
    ['a\u2060b', 2], // word joiner takes no column
    ['·', 2], // CP949 two-byte symbol
    ['…', 2],
    ['😀', 1], // not in CP949: drawn as ?
    ['e\u0301', 2], // a combining mark CP949 cannot encode is drawn as ?
  ])('%j is %i columns', (text, width) => {
    expect(displayWidth(text)).toBe(width);
  });
  it('padEndToWidth, truncateToWidth and wrapToWidth count Hangul as 2 and stay within the width', () => {
    expect(padEndToWidth('한', 4)).toBe('한  ');
    const cut = truncateToWidth('대우조선해양', 7);
    expect(cut.endsWith('…')).toBe(true);
    expect(displayWidth(cut)).toBeLessThanOrEqual(7);
    for (const line of wrapToWidth('대우조선해양 Daewoo 계열사 37곳 · 정리', 10)) expect(displayWidth(line)).toBeLessThanOrEqual(10);
  });
});

describe('charWidth = the grid rule for one character', () => {
  it.each([
    ['', 0],
    ['A', 1],
    [' ', 1],
    ['가', 2],
    ['大', 2],
    ['·', 2],
    ['…', 2],
    ['é', 1], // not in CP949, drawn as ?
    ['😀', 1],
    ['\u0301', 1],
    ['\u200b', 0],
    ['\u2060', 0],
    ['\n', 0],
  ])('%j is %i columns', (ch, width) => {
    expect(charWidth(ch)).toBe(width);
  });
});

describe('unicodeWidth (Unicode rule, kept for comparison)', () => {
  it.each([
    ['한글', 4],
    ['\uff21', 2],
    ['e\u0301', 1], // combining accent takes no column
    ['\u1161', 0], // conjoining Hangul medial vowel
    ['a\u2060b', 2], // word joiner (fix brought over from the handoff branch)
    ['·', 1],
    ['…', 1],
    ['😀', 2],
  ])('%j is %i columns', (text, width) => {
    expect(unicodeString(text)).toBe(width);
  });
});
