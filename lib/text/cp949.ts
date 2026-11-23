/**
 * 1998년 한국 PC통신 단말기의 글자 폭 규칙 (완성형 KS C 5601 / 확장 완성형 CP949).
 *
 * - ASCII 출력 가능 문자(0x20–0x7E): 반각 1칸
 * - CP949 2바이트 코드로 표현되는 글자(한글 완성형, 한자, 전각 기호, 괘선 등): 전각 2칸
 * - 그 밖의 글자(조합형 자모, 이모지, CP949에 없는 라틴 문자 등): 표현 불가(-1).
 *   화면에 넣기 전에 `sanitizeForGrid`가 `?`(1칸)로 바꾼다. 조합형은 받지 않는다.
 *
 * 판정표는 시작할 때 한 번 만든다(buildTable 참고).
 */

let table: Set<number> | null = null;

/**
 * CP949 = KS X 1001(완성형, 0xA1A1–0xFEFE) + 확장 완성형(UHC) 한글 8,822자.
 * UHC 확장 영역(0x8141–0xC652)에는 KS X 1001에 없는 현대 한글 음절만 들어 있으므로,
 * 결과적으로 CP949의 한글은 U+AC00–U+D7A3 11,172자 전체다.
 * Node(ICU)의 euc-kr 디코더는 엄격한 EUC-KR이라 UHC를 풀지 못하고 브라우저는 푼다.
 * 환경마다 결과가 달라지지 않도록 디코더는 KS X 1001 영역에만 쓰고, UHC 한글은 범위로 더한다.
 */
function buildTable(): Set<number> {
  const set = new Set<number>();
  for (let cp = 0xac00; cp <= 0xd7a3; cp++) set.add(cp);
  const dec = new TextDecoder('euc-kr', { fatal: false });
  const buf = new Uint8Array(2);
  for (let lead = 0xa1; lead <= 0xfe; lead++) {
    for (let trail = 0xa1; trail <= 0xfe; trail++) {
      buf[0] = lead;
      buf[1] = trail;
      const s = dec.decode(buf);
      const cp = s.codePointAt(0);
      if (cp === undefined || cp === 0xfffd || s.length !== 1) continue;
      if (cp < 0x80) continue; // 2바이트 자리에서 ASCII로 풀린 경우는 버린다
      set.add(cp);
    }
  }
  return set;
}

function cp949Set(): Set<number> {
  if (!table) table = buildTable();
  return table;
}

/** CP949 2바이트 글자 수(판정표 크기). 확장 완성형 한글 11,172자 + KS X 1001 기호·한자. */
export function cp949TableSize(): number {
  return cp949Set().size;
}

/** 1 = 반각, 2 = 전각, -1 = CP949로 표현할 수 없음. 제어문자는 0. */
export function cp949Width(ch: string): -1 | 0 | 1 | 2 {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return 0;
  if (cp < 0x20 || cp === 0x7f) return 0;
  if (cp < 0x7f) return 1;
  return cp949Set().has(cp) ? 2 : -1;
}

/** 화면에 그리지 않고 버리는 폭 0 문자(제로폭 공백, 방향 표시, 이체 선택자, BOM). */
const ZERO_WIDTH = /[\u200b-\u200f\u2060\ufe00-\ufe0f\ufeff]/gu;

/** CP949에 없지만 1998년 화면에서도 같은 뜻으로 쓰던 ASCII 대체. 표에 없는 글자는 `?`가 된다. */
const ASCII_FALLBACK: Record<string, string> = {
  '\u00a0': ' ', // 줄바꿈 없는 공백
  '\u2010': '-',
  '\u2011': '-',
  '\u2012': '-',
  '\u2013': '-', // en dash
  '\u2014': '-', // em dash
  '\u2212': '-',
  '\u00b4': "'",
};

/**
 * 그리드에 넣을 수 있는 문자열로 바꾼다. NFC로 정규화해 조합된 한글을 완성형으로 모으고,
 * 남는 조합형 자모·이모지 등 표현할 수 없는 글자는 `?`로 바꾼다. 제어문자 중 `\n` `\r` `\b`만 남긴다.
 */
export function sanitizeForGrid(text: string): string {
  let out = '';
  for (const ch of text.normalize('NFC').replace(ZERO_WIDTH, '')) {
    if (ch === '\n' || ch === '\r' || ch === '\b') {
      out += ch;
      continue;
    }
    if (ch === '\t') {
      out += ' ';
      continue;
    }
    const w = cp949Width(ch);
    if (w === 0) continue;
    if (w > 0) {
      out += ch;
      continue;
    }
    const fb = ASCII_FALLBACK[ch];
    out += fb ?? '?';
  }
  return out;
}
