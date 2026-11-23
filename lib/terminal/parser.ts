/**
 * 명령 해석기. 입력 한 줄 → Command. 어떤 입력에도 예외를 내지 않는다.
 * 메인 명령: HELP, TRACE, WHOIS, LINEAGE, SOURCE, TO 2026.
 * 보조 명령(목업에서 이어 온 것): LIST, EVENT, READ, ASK, GAPS, LANG, COLOR, CRT, CLS, MODERN, BYE.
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
  | { kind: 'LIST' }
  | { kind: 'EVENT'; year: number | null }
  | { kind: 'READ'; arg: string }
  | { kind: 'ASK'; q: string }
  | { kind: 'GAPS' }
  | { kind: 'LANG'; lang: 'en' | 'ko' }
  | { kind: 'COLOR'; theme: 'amber' | 'green' }
  | { kind: 'CRT'; on: boolean }
  | { kind: 'CLS' }
  | { kind: 'MODERN' }
  | { kind: 'BYE' }
  | { kind: 'UNKNOWN'; raw: string; suggest: string | null };

export const MAIN_COMMANDS = ['HELP', 'TRACE', 'WHOIS', 'LINEAGE', 'SOURCE', 'TO'] as const;
export const AUX_COMMANDS = ['LIST', 'EVENT', 'READ', 'ASK', 'GAPS', 'LANG', 'COLOR', 'CRT', 'CLS', 'MODERN', 'BYE'] as const;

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
  const [head = '', ...rest] = raw.split(/\s+/);
  const arg = rest.join(' ');
  const up = head.toUpperCase();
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
    case 'LANG':
      return { kind: 'LANG', lang: /^k/i.test(arg) || arg.startsWith('한') ? 'ko' : 'en' };
    case 'COLOR':
      return { kind: 'COLOR', theme: /^g/i.test(arg) ? 'green' : 'amber' };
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
