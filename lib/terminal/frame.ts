/**
 * 화면 틀(spec 06): 1행 상태줄과 25행 기능키 줄. 순수 함수라 웹·SSH·telnet·테스트가 같은 글자를 쓴다.
 *
 * - 두 줄 모두 정확히 80칸(displayWidth). 구분자는 ASCII ` | `(retro-ux-accessibility: CJK 터미널마다
 *   선 문자 폭이 달라서).
 * - 상태줄에는 아카이브 사실이 없다. 제품 정보(이름표·속도·접속 시간·손님·공개 데이터)만.
 * - 기능키는 동작하는 키만 싣는다. F2 이름은 지금 속도(2400 / FAST).
 * - frameBytes()는 ESC 7(저장) → 1행·25행 쓰기 → CSI 2;24 r(스크롤 영역) → ESC 8(복원).
 *   VT100·xterm이 그대로 해석하므로 SSH·telnet에 따로 길을 두지 않는다.
 */
import type { Lang } from '@/lib/types';
import { displayWidth, padEndToWidth } from '@/lib/text/width';
import { COLS, ROWS } from './grid';

export type FKey = 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6' | 'F10';

export interface FrameState {
  fast: boolean;
  /** 접속 뒤 지난 시간(ms). 프롬프트를 낼 때만 다시 그린다(타이머 없음). */
  elapsedMs: number;
  /** 방금 누른 키. 그 칸을 한 번 반전해 보여 준다(다음 프롬프트에서 풀린다). */
  pressed?: FKey | null;
}

/** 상태줄과 기능키 줄 사이, 내용이 스크롤되는 영역(1-based, 양끝 포함). */
export const REGION_TOP = 2;
export const REGION_BOTTOM = ROWS - 1;

const INV = '\x1b[7m';
const NOINV = '\x1b[27m';

const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
export function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${two(s / 3600)}:${two((s % 3600) / 60)}:${two(s % 60)}`;
}

/** 1행 상태줄 글자(속성 없음), 정확히 80칸. */
export function statusText(state: FrameState, lang: Lang): string {
  const ko = lang === 'ko';
  const fields = [
    'ATLAS-98',
    state.fast ? 'FAST' : '2400 BPS',
    `${ko ? '접속' : 'ONLINE'} ${clock(state.elapsedMs)}`,
    ko ? '손님' : 'GUEST',
    ko ? '공개 데이터만' : 'public data only',
  ];
  return padEndToWidth(` ${fields.join(' | ')}`, COLS);
}

/** 1행 상태줄(반전), 정확히 80칸. */
export function statusLine(state: FrameState, lang: Lang): string {
  return `${INV}${statusText(state, lang)}${NOINV}`;
}

interface KeyDef {
  k: FKey;
  ko: string;
  en: string;
  /** 엔진 명령. F2는 명령 대신 속도를 바꾼다(null). */
  cmd: { ko: string; en: string } | null;
}

const KEYS: KeyDef[] = [
  { k: 'F1', ko: '도움말', en: 'Help', cmd: { ko: 'HELP', en: 'HELP' } },
  { k: 'F2', ko: '', en: '', cmd: null },
  { k: 'F3', ko: '기사', en: 'Articles', cmd: { ko: 'ARTICLES 대우', en: 'ARTICLES DAEWOO' } },
  { k: 'F4', ko: '추적', en: 'Trace', cmd: { ko: 'PATH 대우인터내셔널', en: 'PATH Daewoo International' } },
  { k: 'F5', ko: '2026', en: '2026', cmd: { ko: 'TO 2026', en: 'TO 2026' } },
  { k: 'F6', ko: '원문대조', en: 'Compare', cmd: { ko: 'COMPARE', en: 'COMPARE' } },
  { k: 'F10', ko: '메인', en: 'Main', cmd: { ko: 'GO MAIN', en: 'GO MAIN' } },
];

export const FKEYS: readonly FKey[] = KEYS.map((d) => d.k);

/** 키가 실행할 엔진 명령. F2(속도)는 null. */
export function fkeyCommand(k: FKey, lang: Lang): string | null {
  const d = KEYS.find((x) => x.k === k)!;
  return d.cmd ? d.cmd[lang === 'ko' ? 'ko' : 'en'] : null;
}

const label = (d: KeyDef, state: FrameState, lang: Lang) =>
  d.k === 'F2' ? (state.fast ? 'FAST' : '2400') : lang === 'ko' ? d.ko : d.en;

/** The name row 25 prints after a key (`F1 Help`): the phone key bar shows the same words. */
export function fkeyLabel(k: FKey, state: FrameState, lang: Lang): string {
  return label(KEYS.find((x) => x.k === k)!, state, lang);
}

const GAP = '  ';

/** 25행의 각 키 칸 위치(0-based 열, 끝 열 포함). 웹의 클릭 영역에 쓴다. */
export function keyCells(state: FrameState, lang: Lang): { k: FKey; from: number; to: number }[] {
  const out: { k: FKey; from: number; to: number }[] = [];
  let col = 1;
  for (const d of KEYS) {
    const w = displayWidth(`${d.k} ${label(d, state, lang)}`);
    out.push({ k: d.k, from: col, to: col + w - 1 });
    col += w + GAP.length;
  }
  return out;
}

/** 25행 기능키 줄 글자(속성 없음), 정확히 80칸. */
export function keyBarText(state: FrameState, lang: Lang): string {
  return padEndToWidth(` ${KEYS.map((d) => `${d.k} ${label(d, state, lang)}`).join(GAP)}`, COLS);
}

/** 25행 기능키 줄: 키 번호는 반전, 방금 누른 키는 이름까지 반전. 정확히 80칸. */
export function keyBar(state: FrameState, lang: Lang): string {
  const parts = KEYS.map((d) => {
    const name = label(d, state, lang);
    return state.pressed === d.k ? `${INV}${d.k} ${name}${NOINV}` : `${INV}${d.k}${NOINV} ${name}`;
  });
  const plain = keyBarText(state, lang);
  const pad = ' '.repeat(Math.max(0, COLS - displayWidth(plain.trimEnd())));
  return ` ${parts.join(GAP)}${pad}`;
}

/** 틀을 그리는 바이트: 커서 저장 → 1행 → 25행 → 스크롤 영역 → 커서 복원. */
export function frameBytes(state: FrameState, lang: Lang): string {
  return `\x1b7\x1b[0m\x1b[1;1H${statusLine(state, lang)}\x1b[${ROWS};1H${keyBar(state, lang)}\x1b[0m\x1b[${REGION_TOP};${REGION_BOTTOM}r\x1b8`;
}

/** 틀을 걷는 바이트: 스크롤 영역을 화면 전체로(타임머신 TUI가 25줄을 다 쓸 때). */
export const FRAME_OFF = '\x1b[r';
