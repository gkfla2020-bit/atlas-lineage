/** 엔진 출력 서식 도우미. 모든 폭 계산은 CP949 폭(displayWidth)으로 한다. */
import type { Lang } from '@/lib/types';
import { displayWidth, padEndToWidth, truncateToWidth, wrapToWidth } from '@/lib/text/width';

const ESC = '\x1b[';
export const A = {
  b: (s: string) => `${ESC}1m${s}${ESC}22m`,
  d: (s: string) => `${ESC}2m${s}${ESC}22m`,
  r: (s: string) => `${ESC}7m${s}${ESC}27m`,
  u: (s: string) => `${ESC}4m${s}${ESC}24m`,
  hi: (s: string) => `${ESC}93m${s}${ESC}39m`,
  /** 하늘색(괘선·상자 테두리). PC통신 메뉴의 상자 선 색. */
  cy: (s: string) => `${ESC}96m${s}${ESC}39m`,
  link: (url: string, text = url) => `\x1b]8;;${url}\x07${ESC}4m${text}${ESC}24m\x1b]8;;\x07`,
};

export function t(lang: Lang, en: string, ko: string) {
  return lang === 'ko' ? ko : en;
}

/** 글을 줄바꿈하고 줄마다 스타일을 입힌다. 줄 폭은 cols-1 이하. */
export function para(text: string, cols: number, indent = '', style?: (s: string) => string): string[] {
  const w = Math.max(12, cols - 1 - displayWidth(indent));
  return wrapToWidth(text, w).map((l) => indent + (style ? style(l) : l));
}

export function rule(cols: number, ch = '-') {
  return A.d(ch.repeat(Math.max(10, Math.min(cols - 1, 78))));
}

export function header(title: string, cols: number): string[] {
  const w = Math.min(cols - 1, 78);
  const inner = ` ${truncateToWidth(title, w - 2)} `;
  const pad = Math.max(0, w - displayWidth(inner));
  // 화면 제목 막대: 하늘색 막대에 바탕색 글자(1990년대 PC통신 화면의 제목줄, spec 07).
  return [A.r(A.cy(inner + ' '.repeat(pad)))];
}

/** `라벨    값` 한 항목. 값이 길면 라벨 폭만큼 들여 쓴다. */
export function field(label: string, value: string, cols: number, labelW = 12, style?: (s: string) => string): string[] {
  const indent = ' '.repeat(labelW + 2);
  const lines = wrapToWidth(value, Math.max(12, cols - 1 - labelW - 2));
  return lines.map((l, i) => (i === 0 ? `  ${A.b(padEndToWidth(label, labelW))}` : indent) + (style ? style(l) : l));
}

export { displayWidth, padEndToWidth, truncateToWidth, wrapToWidth };
