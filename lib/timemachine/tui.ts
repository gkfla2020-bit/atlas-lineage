/**
 * 1998 타임머신 TUI의 상태 전이. DOM이 없어 테스트가 키 입력을 그대로 먹여 볼 수 있다.
 *
 * 명령 문법(엔진이 `TUI ...`로 넘긴다): 상태는 언제나 `TUI <동사> [인자]` 한 줄로만 바뀐다.
 *   `TUI 1999`            그 해로 이동
 *   `TUI KEY LEFT`        키 하나(←→↑↓ Enter P S Space F1 F3 Esc N PgUp PgDn FLOW_TICK …)
 *   `TUI SEL 3`           가지 선택(마우스 클릭)
 *   `TUI GAP`             선택한 가지의 [GAP] 사유·출처 모달
 *   `TUI SAVE TXT`        도트 프린터 보고서 TXT 내려받기
 *   `TUI CMD WHOIS 대우조선해양`  명령줄 실행(결과는 읽기 모달)
 *   `TUI OFF`             타임머신에서 나가기
 * 마우스 클릭도 같은 문자열을 실행하므로(hotspot cmd) 키와 클릭이 같은 길을 쓴다.
 */
import type { TmCtx, TmModal, TmState } from './screen';
import { drawGap, drawHelp, drawMain, drawPrint, drawReader, FLOW_END } from './screen';
import { clockFor } from './screen';
import {
  defaultBranchIndex,
  frameFor,
  nameAt,
  sourcesOf,
  TM_YEARS,
  textOf,
  yearIndex,
  type TmBranch,
  type TmYear,
} from './model';
import type { Effect } from '@/lib/terminal/effects';
import type { Hotspot } from './screen';

export interface TmRunCtx extends TmCtx {
  /** 명령줄 실행(엔진이 넣어 준다). ANSI가 섞인 줄을 그대로 돌려준다. */
  run: (cmd: string) => string[];
}

export interface TmResult {
  /** null이면 타임머신을 나간다. */
  state: TmState | null;
  lines: string[];
  hotspots: Hotspot[];
  effects: Effect[];
}

export const tmInitialCtx = (year: TmYear, sound: boolean) => ({ year, sound });

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** 새 시점으로 들어간다: 물줄기가 처음부터 흐른다. */
export function enterYear(state: TmState, year: TmYear): TmState {
  return { ...state, year, cursor: defaultBranchIndex(year), flow: 0, flowing: true, modal: null, typing: false, flash: null };
}

function selected(state: TmState): TmBranch | undefined {
  return frameFor(state.year).branches[state.cursor];
}

/** 화면 한 장을 그린다(모달이 있으면 모달). */
export function renderTm(state: TmState, ctx: TmCtx): { lines: string[]; hotspots: Hotspot[] } {
  const m = state.modal;
  if (m && m.kind === 'gap') return drawGap(state, ctx);
  if (m && m.kind === 'help') return drawHelp(state, ctx);
  if (m && m.kind === 'print') return drawPrint(state, ctx, buildPrintReport(state, ctx));
  if (m && (m.kind === 'reader' || m.kind === 'whois')) return drawReader(state, ctx);
  return drawMain(state, ctx);
}

function withRender(state: TmState | null, ctx: TmCtx, effects: Effect[]): TmResult {
  if (!state) {
    return { state: null, lines: [], hotspots: [], effects: [...effects, { type: 'tui', on: false }] };
  }
  const s = renderTm(state, ctx);
  return { state, lines: s.lines, hotspots: s.hotspots, effects };
}

// ---------------------------------------------------------------- 키

const printTicks = (state: TmState) => (state.modal && state.modal.kind === 'print' ? state.modal.printed : 0);
function openReader(state: TmState, title: string, lines: string[], ctx: TmRunCtx): TmResult {
  const clean = lines.map((l) => l);
  if (!clean.length) clean.push('');
  const next: TmState = { ...state, typing: false, modal: { kind: 'reader', title, lines: clean, scroll: 0 } };
  return withRender(next, ctx, []);
}

function commandLine(state: TmState, text: string, ctx: TmRunCtx): TmResult {
  const cmd = text.trim();
  if (!cmd) return withRender({ ...state, typing: false, flash: null }, ctx, []);
  if (/^(tui|timemachine)\s+off$/i.test(cmd) || /^menu$/i.test(cmd) || /^bye$/i.test(cmd)) {
    return withRender(null, ctx, []);
  }
  if (/^go\s+(\d{4})$/i.test(cmd)) {
    const y = Number(/^go\s+(\d{4})$/i.exec(cmd)![1]);
    if ((TM_YEARS as readonly number[]).includes(y)) {
      return withRender(enterYear({ ...state, typing: false }, y as TmYear), ctx, [{ type: 'flash' }, { type: 'sound', cue: 'beep' }]);
    }
    const msg = {
      ko: `GO ${y} — 연도 바는 1998·1999·2000·2005·2023·2026만 있습니다`,
      en: `GO ${y} — the bar only has 1998·1999·2000·2005·2023·2026`,
    };
    return withRender({ ...state, typing: false, flash: msg }, ctx, []);
  }
  if (/^to\s+2026$/i.test(cmd)) {
    return withRender(null, ctx, [{ type: 'mode', mode: 'modern', year: 2026, requestedAt: Date.now() }]);
  }
  return openReader(state, cmd, ctx.run(cmd), ctx);
}

function keyEvent(state: TmState, key: string, ctx: TmRunCtx): TmResult {
  const k = key.toUpperCase();
  const m = state.modal;

  // ---------- 모달이 열려 있을 때
  if (m) {
    if (k === 'ESC') return withRender({ ...state, modal: null, typing: false }, ctx, []);
    if (m.kind === 'gap') {
      if (k === 'N') {
        const b = selected(state);
        const count = b?.gapIds?.length ?? 0;
        const nextIndex = count ? (m.gapIndex + 1) % count : 0;
        return withRender({ ...state, modal: { ...m, gapIndex: nextIndex } }, ctx, [{ type: 'sound', cue: 'click' }]);
      }
      // [Enter] 그 가지의 1차 사료를 연다(모달의 클릭 버튼과 같은 길).
      if (k === 'ENTER') {
        const frame = frameFor(state.year);
        const b = frame.branches.find((x) => x.key === m.branch) ?? selected(state);
        const id = b?.leadSource;
        if (!id) return withRender(state, ctx, []);
        return openReader(state, `SOURCE ${id}`, ctx.run(`SOURCE ${id}`), ctx);
      }
      return withRender(state, ctx, []);
    }
    if (m.kind === 'help') {
      return withRender({ ...state, modal: null }, ctx, []);
    }
    if (m.kind === 'print') {
      if (k === 'PRINT_TICK') {
        const total = buildPrintReport(state, ctx).length;
        const printed = Math.min(total, m.printed + 2);
        return withRender({ ...state, modal: { kind: 'print', printed, printing: printed < total } }, ctx, []);
      }
      if (k === 'P' || k === 'PRINT_TICK_END') {
        const total = buildPrintReport(state, ctx).length;
        return withRender({ ...state, modal: { kind: 'print', printed: total, printing: false } }, ctx, []);
      }
      if (k === 'SAVE') return withRender(state, ctx, downloadEffect(state, ctx));
      return withRender(state, ctx, []);
    }
    if (m.kind === 'reader' || m.kind === 'whois') {
      const body = 15;
      const max = Math.max(0, m.lines.length - body);
      if (k === 'UP') return withRender({ ...state, modal: { ...m, scroll: clamp(m.scroll - 1, 0, max) } }, ctx, []);
      if (k === 'DOWN') return withRender({ ...state, modal: { ...m, scroll: clamp(m.scroll + 1, 0, max) } }, ctx, []);
      if (k === 'PGUP') return withRender({ ...state, modal: { ...m, scroll: clamp(m.scroll - 10, 0, max) } }, ctx, []);
      if (k === 'PGDN') return withRender({ ...state, modal: { ...m, scroll: clamp(m.scroll + 10, 0, max) } }, ctx, []);
      if (m.kind === 'whois' && k === 'ENTER') {
        const q = m.q.trim();
        if (!q) return withRender(state, ctx, []);
        const lines = ctx.run(`WHOIS ${q}`);
        return withRender({ ...state, modal: { kind: 'whois', q, lines, scroll: 0, typing: false } }, ctx, []);
      }
      return withRender(state, ctx, []);
    }
    return withRender({ ...state, modal: null }, ctx, []);
  }

  const frame = frameFor(state.year);

  // ---------- 타임머신 화면
  switch (k) {
    case 'LEFT':
    case 'PREV': {
      const i = yearIndex(state.year);
      if (i <= 0) return withRender({ ...state, flash: { ko: '1998이 첫 시점입니다', en: '1998 is the first snapshot' } }, ctx, [{ type: 'sound', cue: 'click' }]);
      return withRender(enterYear(state, TM_YEARS[i - 1]!), ctx, [{ type: 'flash' }, { type: 'sound', cue: 'beep' }]);
    }
    case 'RIGHT':
    case 'NEXT': {
      const i = yearIndex(state.year);
      if (i >= TM_YEARS.length - 1) return withRender({ ...state, flash: { ko: '2026이 마지막 시점입니다', en: '2026 is the last snapshot' } }, ctx, [{ type: 'sound', cue: 'click' }]);
      return withRender(enterYear(state, TM_YEARS[i + 1]!), ctx, [{ type: 'flash' }, { type: 'sound', cue: 'beep' }]);
    }
    case 'SPACE':
      return withRender(enterYear(state, 2026), ctx, [{ type: 'flash' }, { type: 'sound', cue: 'beep' }]);
    case 'UP': {
      const cursor = state.cursor <= 0 ? frame.branches.length - 1 : state.cursor - 1;
      return withRender({ ...state, cursor, flash: null }, ctx, [{ type: 'sound', cue: 'click' }]);
    }
    case 'DOWN': {
      const cursor = state.cursor >= frame.branches.length - 1 ? 0 : state.cursor + 1;
      return withRender({ ...state, cursor, flash: null }, ctx, [{ type: 'sound', cue: 'click' }]);
    }
    case 'ENTER':
      return withRender({ ...state, flow: 0, flowing: true, flash: null }, ctx, [{ type: 'sound', cue: 'water' }]);
    case 'FLOW_TICK': {
      if (!state.flowing) return withRender(state, ctx, []);
      const flow = state.flow + 1;
      return withRender({ ...state, flow: Math.min(FLOW_END, flow), flowing: flow < FLOW_END }, ctx, []);
    }
    case 'FLOW_END':
      return withRender({ ...state, flow: FLOW_END, flowing: false }, ctx, []);
    case 'S': {
      const sound = !state.sound;
      return withRender(
        { ...state, sound, flash: { ko: `레트로 사운드 ${sound ? '켜짐' : '꺼짐'}`, en: `retro sound ${sound ? 'on' : 'off'}` } },
        ctx,
        [{ type: 'sound', cue: sound ? 'beep' : 'click' }, { type: 'sound-state', on: sound }],
      );
    }
    case 'F1':
      return withRender({ ...state, modal: { kind: 'help' } }, ctx, [{ type: 'sound', cue: 'click' }]);
    case 'F3':
      return withRender(
        { ...state, modal: { kind: 'whois', q: '', lines: [], scroll: 0, typing: true }, typing: true, flash: null },
        ctx,
        [{ type: 'sound', cue: 'click' }],
      );
    case 'GAP':
    case 'G': {
      const b = selected(state);
      if (!b || !b.gapIds?.length) {
        return withRender(
          { ...state, flash: { ko: '이 가지에는 [GAP] 표시가 없습니다 (모든 구간 확인됨)', en: 'no [GAP] on this branch — every segment is verified' } },
          ctx,
          [{ type: 'sound', cue: 'click' }],
        );
      }
      return withRender({ ...state, modal: { kind: 'gap', branch: b.key, gapIndex: 0 } }, ctx, [{ type: 'sound', cue: 'gap' }]);
    }
    case 'P': {
      return withRender(
        { ...state, modal: { kind: 'print', printed: 0, printing: true } },
        ctx,
        [{ type: 'sound', cue: 'modem' }],
      );
    }
    case 'ESC':
      return withRender(null, ctx, [{ type: 'sound', cue: 'click' }]);
    case ':':
    case 'SLASH':
      return withRender({ ...state, typing: true, flash: null }, ctx, [{ type: 'sound', cue: 'click' }]);
    default:
      return withRender(state, ctx, []);
  }
}

// ---------------------------------------------------------------- 내려받기

function reportFileName(state: TmState, ctx: TmCtx): string {
  const stamp = clockFor(state, ctx).replace(/[: ]/g, '').replace(/-/g, '');
  return `atlas-1998-timemachine-${state.year}-${stamp}.txt`;
}

function downloadEffect(state: TmState, ctx: TmCtx): Effect[] {
  const text = buildPrintReport(state, ctx).join('\n') + '\n';
  return [{ type: 'download', name: reportFileName(state, ctx), text }];
}

// ---------------------------------------------------------------- 도트 프린터 보고서

/** 도트 프린터로 찍는 보고서(플레인 텍스트). 화면 모달과 TXT 내려받기가 같은 글자를 쓴다. */
export function buildPrintReport(state: TmState, ctx: TmCtx): string[] {
  const lang = ctx.lang;
  const frame = frameFor(state.year);
  const ko = lang === 'ko';
  const out: string[] = [];
  const bar = '='.repeat(60);
  out.push('ATLAS LINEAGE :: 1998 TIMEMACHINE ARCHIVE REPORT');
  out.push(ko ? '서울경제 아카이브 단말기 · 도트 프린터 9PIN' : 'SEOUL ECONOMIC DAILY ARCHIVE · DOT MATRIX 9PIN');
  out.push(bar);
  out.push(`${ko ? '시점' : 'SNAPSHOT'} ${state.year} · ${textOf(frame.counter, lang)}`);
  out.push(`${ko ? '출력' : 'PRINTED'} ${clockFor(state, ctx)} KST · ${ko ? '화면' : 'screen'} ${state.cursor + 1}/${frame.branches.length}`);
  out.push(`${ko ? '설명' : 'NOTE'} ${textOf(frame.note, lang)}`);
  out.push(bar);
  out.push('');
  frame.branches.forEach((b, i) => {
    const mark = i === state.cursor ? '>' : ' ';
    out.push(`${mark}${i + 1}. ${nameAt(b, state.year)}`);
    out.push(`   ${textOf(b.status, lang)}`);
    for (const e of b.eventIds) {
      const ev = ctx.repo.publicEvent(e);
      if (!ev) continue;
      out.push(`   [${ev.date}] ${ko ? ev.title.ko : ev.title.en}`);
    }
    for (const f of b.money) out.push(`   $ ${textOf(f.text, lang)}  (${f.sources.join(', ')})`);
    for (const f of b.after) out.push(`   > ${textOf(f.text, lang)}  (${f.sources.join(', ')})`);
    if (b.gapIds?.length) out.push(`   [GAP] ${b.gapIds.join(', ')}`);
    out.push(`   ${ko ? '출처' : 'sources'}: ${sourcesOf(b).join(' · ')}`);
    out.push('');
  });
  out.push(bar);
  out.push(ko ? '모든 사실은 data/groups/daewoo.json의 서울경제 기사로 확인했다.' : 'Every fact is verified against Seoul Economic Daily articles in data/groups/daewoo.json.');
  out.push(ko ? '확인되지 않은 구간은 [GAP]으로 남겼다. 지어내지 않는다.' : 'Unverified segments are kept as [GAP]; nothing is invented.');
  out.push(`ATLAS-98 · ${state.year} · EOF`);
  return out;
}

// ---------------------------------------------------------------- 진입점

/** `TUI`/`TUI 1999`/`TUI OFF`/`TUI KEY …` 등 엔진이 넘긴 한 줄을 처리한다. */
export function tmApply(state: TmState, argv: string, ctx: TmRunCtx): TmResult {
  const arg = argv.trim();
  if (!arg) return withRender(enterYear(state, state.year), ctx, []);
  const [head, ...rest] = arg.split(/\s+/);
  const verb = (head ?? '').toUpperCase();
  const tailText = rest.join(' ');
  if (/^\d{4}$/.test(verb)) {
    const y = Number(verb);
    if (!(TM_YEARS as readonly number[]).includes(y)) {
      return withRender(
        { ...state, flash: { ko: `${y}년은 연도 바에 없습니다 (1998·1999·2000·2005·2023·2026)`, en: `${y} is not on the bar (1998·1999·2000·2005·2023·2026)` } },
        ctx,
        [],
      );
    }
    return withRender(enterYear(state, y as TmYear), ctx, [{ type: 'flash' }, { type: 'sound', cue: 'beep' }]);
  }
  switch (verb) {
    case 'OFF':
      return withRender(null, ctx, []);
    case 'KEY':
      return keyEvent(state, tailText, ctx);
    case 'SEL': {
      const i = Number(tailText);
      const max = frameFor(state.year).branches.length - 1;
      if (!Number.isInteger(i) || i < 0 || i > max) return withRender(state, ctx, []);
      return withRender({ ...state, cursor: i, flash: null, modal: null }, ctx, [{ type: 'sound', cue: 'click' }]);
    }
    case 'GAP': {
      const branches = frameFor(state.year).branches;
      const i = tailText ? branches.findIndex((x) => x.key === tailText) : -1;
      return keyEvent(i >= 0 ? { ...state, cursor: i } : state, 'GAP', ctx);
    }
    case 'SAVE':
      return withRender(state, ctx, downloadEffect(state, ctx));
    case 'WHOIS': {
      if (!tailText) return keyEvent(state, 'F3', ctx);
      // 검색 결과는 검색 모달 그대로 보여 준다(제목에 입력한 이름이 남는다).
      const lines = ctx.run(`WHOIS ${tailText}`);
      const modal: TmModal = { kind: 'whois', q: tailText, lines: lines.length ? lines : [''], scroll: 0, typing: false };
      return withRender({ ...state, typing: false, modal }, ctx, []);
    }
    case 'CMD':
      return commandLine(state, tailText, ctx);
    case 'SOUND':
      return keyEvent({ ...state, sound: !state.sound }, 'S', ctx);
    default:
      return withRender(state, ctx, []);
  }
}

/** 모달 없이 바로 그리는 첫 화면(엔진이 `TUI`를 받았을 때). */
export function tmEnter(year: TmYear, sound: boolean, ctx: TmRunCtx): TmResult {
  const state = enterYear(
    { year, cursor: 0, flow: 0, flowing: true, sound, typing: false, modal: null, flash: null },
    year,
  );
  return withRender(state, ctx, [{ type: 'tui', on: true }, { type: 'flash' }, { type: 'sound', cue: 'modem' }]);
}

export type { TmModal, TmState };
