/**
 * Terminal display width. Hangul, CJK ideographs, kana and full-width forms take two
 * columns; combining marks and zero-width characters take none. Every padding or wrapping
 * calculation in the terminal must use these helpers, never `string.length`
 * (steering: retro-ux-accessibility.md).
 */
import { cp949Width } from './cp949';

function isZeroWidth(cp: number): boolean {
  return (
    (cp >= 0x0300 && cp <= 0x036f) || // combining diacritics
    (cp >= 0x1160 && cp <= 0x11ff) || // Hangul Jamo medial vowels and finals (conjoining)
    (cp >= 0x200b && cp <= 0x200f) || // zero-width space, joiners, direction marks
    cp === 0x2060 || // word joiner (from the 2026-11-24 handoff branch)
    (cp >= 0x20d0 && cp <= 0x20ff) || // combining marks for symbols
    (cp >= 0xfe00 && cp <= 0xfe0f) || // variation selectors
    cp === 0xfeff
  );
}

function isWide(cp: number): boolean {
  return (
    (cp >= 0x1100 && cp <= 0x115f) || // Hangul Jamo initials
    (cp >= 0x2e80 && cp <= 0x303e) || // CJK radicals, punctuation
    (cp >= 0x3041 && cp <= 0x33ff) || // kana, CJK symbols, compatibility
    (cp >= 0x3400 && cp <= 0x4dbf) || // CJK extension A
    (cp >= 0x4e00 && cp <= 0x9fff) || // CJK unified ideographs
    (cp >= 0xa960 && cp <= 0xa97f) || // Hangul Jamo extended-A
    (cp >= 0xac00 && cp <= 0xd7a3) || // Hangul syllables
    (cp >= 0xf900 && cp <= 0xfaff) || // CJK compatibility ideographs
    (cp >= 0xfe30 && cp <= 0xfe4f) || // CJK compatibility forms
    (cp >= 0xff00 && cp <= 0xff60) || // full-width forms
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x1f300 && cp <= 0x1f64f) || // emoji (common blocks)
    (cp >= 0x1f900 && cp <= 0x1f9ff) ||
    (cp >= 0x20000 && cp <= 0x3fffd) // CJK extensions B and later
  );
}

/**
 * Width on the 1998 grid (CP949 rule, lib/text/cp949.ts): ASCII 1, CP949 two-byte glyph 2.
 * A character CP949 cannot encode is drawn as `?` (or its ASCII fallback), so it takes 1.
 * Zero-width characters are dropped by `sanitizeForGrid` and take 0.
 */
export function charWidth(ch: string): number {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return 0;
  if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) return 0; // control characters
  if (cp >= 0x200b && cp <= 0x200f) return 0;
  if (cp === 0x2060 || cp === 0xfeff || (cp >= 0xfe00 && cp <= 0xfe0f)) return 0;
  const w = cp949Width(ch);
  return w === 2 ? 2 : 1;
}

/** Unicode-range width used before the CP949 rule (kept for reference and comparison tests). */
export function unicodeWidth(ch: string): number {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return 0;
  if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) return 0;
  if (isZeroWidth(cp)) return 0;
  return isWide(cp) ? 2 : 1;
}

/** Display width of a string that contains no escape sequences. */
export function displayWidth(text: string): number {
  let width = 0;
  for (const ch of text) width += charWidth(ch);
  return width;
}

/** Pad with spaces on the right up to `width` columns (never truncates). */
export function padEndToWidth(text: string, width: number): string {
  const gap = width - displayWidth(text);
  return gap > 0 ? text + ' '.repeat(gap) : text;
}

/** Cut a string so it fits in `width` columns, adding `ellipsis` when something was cut. */
export function truncateToWidth(text: string, width: number, ellipsis = '…'): string {
  if (displayWidth(text) <= width) return text;
  const room = Math.max(0, width - displayWidth(ellipsis));
  let out = '';
  let used = 0;
  for (const ch of text) {
    const w = charWidth(ch);
    if (used + w > room) break;
    out += ch;
    used += w;
  }
  return out + ellipsis;
}

/**
 * Wrap text to `width` columns. Breaks at spaces when possible; long words and runs of
 * Hangul/CJK break at any character (Korean may break between syllables).
 * Returns at least one line. Every returned line has displayWidth <= width.
 */
export function wrapToWidth(text: string, width: number, indent = ''): string[] {
  const w = Math.max(1, Math.floor(width));
  const indentWidth = displayWidth(indent);
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    let lineWidth = 0;
    const limitFor = () => (lines.length === 0 && line === '' ? w : w);
    const tokens = paragraph.split(/(\s+)/).filter((t) => t.length > 0);
    const pushLine = () => {
      lines.push(line.replace(/\s+$/, ''));
      line = indentWidth < w ? indent : '';
      lineWidth = displayWidth(line);
    };
    for (const token of tokens) {
      const tokenWidth = displayWidth(token);
      if (/^\s+$/.test(token)) {
        if (lineWidth === 0 || line === indent) continue; // no leading spaces
        if (lineWidth + tokenWidth <= limitFor()) {
          line += ' ';
          lineWidth += 1;
        } else {
          pushLine();
        }
        continue;
      }
      if (lineWidth + tokenWidth <= limitFor()) {
        line += token;
        lineWidth += tokenWidth;
        continue;
      }
      if (tokenWidth <= w - (indentWidth < w ? indentWidth : 0) && lineWidth > 0 && line !== indent) {
        pushLine();
        line += token;
        lineWidth += tokenWidth;
        continue;
      }
      for (const ch of token) {
        const cw = charWidth(ch);
        if (lineWidth + cw > w && lineWidth > 0) pushLine();
        if (cw > w) continue; // a character wider than the whole line cannot be shown
        line += ch;
        lineWidth += cw;
      }
    }
    lines.push(line.replace(/\s+$/, ''));
  }
  return lines.length > 0 ? lines : [''];
}
