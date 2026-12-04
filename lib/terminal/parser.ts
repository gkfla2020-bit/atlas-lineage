/**
 * 명령 해석기. 입력 한 줄 → Command. 어떤 입력에도 예외를 내지 않는다.
 * 메인 명령: HELP, TRACE, WHOIS, LINEAGE, SOURCE, TO 2026.
 * PC통신 탐색: GO <코드|번호>, 번호만 입력(번호 선택 메뉴), N/P/Q(쪽 넘기기), SPEED 2400|FAST.
 * 1998 타임머신 TUI: TUI [연도|KEY <키>|SEL <n>|GAP|CMD <명령>|SAVE TXT|OFF].
 * 보조 명령(목업에서 이어 온 것): LIST, EVENT, READ, ASK, GAPS, LANG, COLOR, DIAL, CRT, CLS, MODERN, BYE.
 * ABOUT: 프로젝트 한 화면(2026-12-04). 예전에는 `?unknown command`였다.
 */

export const MAX_INPUT = 500;

export type Command =
  | { kind: 'EMPTY' }
  | { kind: 'HELP' }
  | { kind: 'TRACE'; target: 'count'; n: number; raw: string }
  | { kind: 'TRACE'; target: 'group' }
  | { kind: 'TRACE'; target: 'invalid'; raw: string }
  | { kind: 'WHOIS'; q: string }
  | { kind: 'LINEAGE'; q: string }
  | { kind: 'SOURCE'; docId: string }
  | { kind: 'TO'; year: number | null; raw: string }
  | { kind: 'GO'; target: string }
  | { kind: 'NUMBER'; n: number }
  | { kind: 'PAGE'; dir: 'next' | 'prev' | 'quit' }
  | { kind: 'SPEED'; fast: boolean | null }
  | { kind: 'TUI'; arg: string }
  | { kind: 'LIST' }
  | { kind: 'EVENT'; year: number | null }
  | { kind: 'READ'; arg: string }
  | { kind: 'ASK'; q: string }
  | { kind: 'GAPS' }
  | { kind: 'NEWS'; q: string }
  | { kind: 'PATH'; q: string }
  | { kind: 'OPEN'; target: string }
  | { kind: 'FULL'; target: string }
  | { kind: 'TEXT'; url: string }
  | { kind: 'ARTICLES'; q: string }
  | { kind: 'LANG'; lang: 'en' | 'ko' }
  | { kind: 'COLOR'; theme: 'pc' | 'amber' | 'green' | 'ansi' }
  | { kind: 'STORY'; year: number | null }
  | { kind: 'CRT'; on: boolean }
  | { kind: 'DIAL' }
  | { kind: 'CLS' }
  | { kind: 'COMPARE' }
  | { kind: 'ABOUT' }
  | { kind: 'MODERN' }
  | { kind: 'BYE' }
  | { kind: 'UNKNOWN'; raw: string; suggest: string | null };

export const MAIN_COMMANDS = ['HELP', 'TRACE', 'WHOIS', 'LINEAGE', 'SOURCE', 'TO', 'GO'] as const;
export const AUX_COMMANDS = ['LIST', 'EVENT', 'READ', 'ASK', 'GAPS', 'NEWS', 'PATH', 'OPEN', 'FULL', 'TEXT', 'ARTICLES', 'SPEED', 'TUI', 'LANG', 'COLOR', 'STORY', 'COMPARE', 'ABOUT', 'DIAL', 'CRT', 'CLS', 'MODERN', 'BYE'] as const;

const ALIASES: Record<string, string> = {
  '?': 'HELP',
  도움말: 'HELP',
  추적: 'TRACE',
  누구: 'WHOIS',
  계보: 'LINEAGE',
  출처: 'SOURCE',
  LS: 'LIST',
  EVENTS: 'EVENT',
  COLOUR: 'COLOR',
  CLEAR: 'CLS',
  EXIT: 'MODERN',
  QUIT: 'BYE',
  이동: 'GO',
  메뉴: 'MENU',
  MENU: 'MENU',
  TOP: 'MENU',
  속도: 'SPEED',
  TIMEMACHINE: 'TUI',
  ARTICLE: 'ARTICLES',
  CHRONICLE: 'ARTICLES',
  기사: 'ARTICLES',
  연대기: 'ARTICLES',
  TM: 'TUI',
  ATDT: 'DIAL',
  접속음: 'DIAL',
  소개: 'ABOUT',
  INFO: 'ABOUT',
  타임머신: 'TUI',
};

/** 제어문자를 공백으로 바꾸고, 500자로 자르고, 앞뒤 공백을 지운다. */
export function normalizeInput(line: string): string {
  const s = String(line ?? '');
  return Array.from(s.replace(/[\u0000-\u001f\u007f]+/g, ' '))
    .slice(0, MAX_INPUT)
    .join('')
    .trim();
}

function suggest(word: string): string | null {
  const all = [...MAIN_COMMANDS, ...AUX_COMMANDS];
  const w = word.toUpperCase();
  if (w.length < 2) return null;
  return all.find((k) => k.startsWith(w.slice(0, 2))) ?? null;
}

/** 정수 문자열만 숫자로 본다(37.5, 1e3, 0x25는 정수 인자가 아니다). */
function intArg(s: string): number | null {
  if (!/^[+-]?\d{1,15}$/.test(s)) return null;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : null;
}

export function parse(line: string): Command {
  const raw = normalizeInput(line);
  if (!raw) return { kind: 'EMPTY' };
  if (/^\d{1,4}$/.test(raw)) return { kind: 'NUMBER', n: Number(raw) };
  if (/^[npq]$/i.test(raw) || raw === '다음' || raw === '이전') {
    const k = raw.toLowerCase();
    return { kind: 'PAGE', dir: k === 'n' || raw === '다음' ? 'next' : k === 'p' || raw === '이전' ? 'prev' : 'quit' };
  }
  const [head = '', ...rest] = raw.split(/\s+/);
  const arg = rest.join(' ');
  const up = head.toUpperCase();
  // 모뎀 명령으로 다시 걸기: ATDT 2026은 TO 2026과 같다(F5와 같은 길).
  if (up === 'ATDT' && /^2026$/.test(arg.trim())) return parse('TO 2026');
  const cmd = ALIASES[up] ?? ALIASES[head] ?? up;

  switch (cmd) {
    case 'HELP':
      return { kind: 'HELP' };
    case 'TRACE': {
      if (!arg || /^(daewoo|group|대우|대우그룹)$/i.test(arg)) return { kind: 'TRACE', target: 'group' };
      const n = intArg(arg);
      if (n !== null) return { kind: 'TRACE', target: 'count', n, raw: arg };
      return { kind: 'TRACE', target: 'invalid', raw: arg };
    }
    case 'WHOIS':
      return { kind: 'WHOIS', q: arg };
    case 'LINEAGE':
      return { kind: 'LINEAGE', q: arg };
    case 'SOURCE':
      return { kind: 'SOURCE', docId: arg };
    case 'TO': {
      const y = rest.length === 1 ? intArg(rest[0]!) : null;
      return { kind: 'TO', year: y, raw: arg };
    }
    case 'GO':
      return { kind: 'GO', target: arg.toUpperCase() || 'MAIN' };
    case 'MENU':
      return { kind: 'GO', target: 'MAIN' };
    case 'SPEED':
      return { kind: 'SPEED', fast: /^f|^빠/i.test(arg) ? true : /^(2400|slow|느)/i.test(arg) ? false : null };
    case 'TUI':
      return { kind: 'TUI', arg };
    case 'LIST':
      return { kind: 'LIST' };
    case 'EVENT':
      return { kind: 'EVENT', year: intArg(arg) };
    case 'READ':
      return { kind: 'READ', arg };
    case 'ASK':
      return { kind: 'ASK', q: arg };
    case 'GAPS':
      return { kind: 'GAPS' };
    case 'NEWS':
      return { kind: 'NEWS', q: arg };
    case 'PATH':
      return { kind: 'PATH', q: arg };
    case 'OPEN':
      return { kind: 'OPEN', target: arg.trim() };
    case 'FULL':
      return { kind: 'FULL', target: arg.trim() };
    case 'TEXT':
      return { kind: 'TEXT', url: arg.trim() };
    case 'ARTICLES':
      return { kind: 'ARTICLES', q: arg.trim() };
    case 'LANG':
      return { kind: 'LANG', lang: /^k/i.test(arg) || arg.startsWith('한') ? 'ko' : 'en' };
    case 'COLOR':
      return { kind: 'COLOR', theme: /^g/i.test(arg) ? 'green' : /^an/i.test(arg) ? 'ansi' : /^(pc|bl|파)/i.test(arg) ? 'pc' : 'amber' };
    case 'STORY': {
      const n = Number(arg.trim());
      if (!arg.trim()) return { kind: 'STORY', year: null };
      // 1-3은 1막(1998, 1999, 2000)의 순서, 네 자리는 연도
      const years = [1998, 1999, 2000];
      if (Number.isInteger(n) && n >= 1 && n <= 3) return { kind: 'STORY', year: years[n - 1]! };
      return { kind: 'STORY', year: Number.isInteger(n) ? n : -1 };
    }
    case 'COMPARE':
      return { kind: 'COMPARE' };
    case 'ABOUT':
      return { kind: 'ABOUT' };
    case 'DIAL':
      return { kind: 'DIAL' };
    case 'CRT':
      return { kind: 'CRT', on: !/^off/i.test(arg) };
    case 'CLS':
      return { kind: 'CLS' };
    case 'MODERN':
      return { kind: 'MODERN' };
    case 'BYE':
      return { kind: 'BYE' };
    default:
      return { kind: 'UNKNOWN', raw: head, suggest: suggest(head) };
  }
}
