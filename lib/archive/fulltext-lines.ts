/**
 * 기사 전문 → 80×25 터미널 줄(웹 터미널과 SSH·telnet이 같이 쓴다, 2026-11-30).
 * CP949 화면에 없는 기호는 비슷한 글자로 바꾼다(©, 긴 줄표 등).
 */
import type { Lang, Localized } from '@/lib/types';
import { wrapToWidth } from '@/lib/text/width';

export interface FullTextLike {
  title: string;
  url: string;
  paragraphs: string[];
  rights: Localized;
}

/** CP949(KS X 1001)에 없는 기호를 바꾼다. */
export const gridSafe = (s: string) =>
  s
    .replace(/©/g, '(c)')
    .replace(/[\u2014\u2013\u2212]/g, '-')
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[\u00A0\u2009\u200B]/g, ' ');

export function fullTextLines(ft: FullTextLike | null, lang: Lang, withTitle = false, width = 76): string[] {
  const ko = lang === 'ko';
  if (!ft) {
    const note = ko ? '전문 파일이 없습니다(npm run fetch:fulltext 뒤에 보입니다). OPEN으로 원문 페이지를 여세요.' : 'No full-text file here (run npm run fetch:fulltext first). OPEN opens the original page.';
    return wrapToWidth(note, width).map((l) => `  ${l}`);
  }
  const out: string[] = [''];
  if (withTitle) out.push(...wrapToWidth(gridSafe(ft.title), width).map((l) => `  \x1b[1m${l}\x1b[22m`), '');
  for (const p of ft.paragraphs) out.push(...wrapToWidth(gridSafe(p), width).map((l) => `  ${l}`), '');
  out.push(...wrapToWidth(gridSafe(`${ko ? ft.rights.ko : ft.rights.en} ${ft.url}`), width).map((l) => `  \x1b[2m${l}\x1b[22m`), '');
  return out;
}
