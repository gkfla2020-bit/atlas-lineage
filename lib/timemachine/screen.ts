/**
 * 1998 타임머신 TUI 화면. 80×25 문자 그리드의 24줄(0~23)에 그린다(25번째 줄은 프롬프트).
 *
 *   row 0   연도 타임머신 바   ← [1998]---[1999]---[2000]---[2005]---[2023]---[2026] →
 *   row 1   연도 연동 시계 · 생존 카운터 · 소리 상태
 *   row 2   괘선
 *   row 3   두 단 머리글 (좌: 분열 흐름 / 우: 숨은 이야기)
 *   row 4~18 좌: 분열 구조 + `░▒▓█` 물줄기 · 우: 3겹 숨은 이야기
 *   row 19  괘선
 *   row 20  [서울경제] 1차 사료 제목
 *   row 21  원문 인용 + 기사 ID
 *   row 22  단축키 바 (F1·F3·Enter·P·S·Space·Esc)
 *   row 23  상태·안내 한 줄
 *
 * 모든 글자는 CP949 폭 규칙(displayWidth)으로 배치한다. 괘선 글자(─│┌┐└┘)는 전각 2칸이라
 * 폭 계산이 맞으면 상자가 어긋나지 않는다.
 */
import type { Lang } from '@/lib/types';
import type { ArchiveRepo } from '@/lib/archive/repo';
import { stripAnsi } from '@/lib/terminal/ansi';
import { A, t } from '@/lib/terminal/format';
import { displayWidth, padEndToWidth, truncateToWidth, wrapToWidth } from '@/lib/text/width';
import {
  defaultBranchIndex,
  englishNameAt,
  frameFor,
  nameAt,
  sourcesOf,
  TM_YEARS,
  textOf,
  type TmBranch,
  type TmFrame,
  type TmYear,
} from './model';

/** 화면 클릭 영역: 행과 표시 열 범위 → 실행할 명령. */
export interface Hotspot {
  row: number;
  start: number;
  end: number;
  key: string;
  cmd: string;
}

export const TM_COLS = 80;
export const TM_ROWS = 24;
const RULE_W = 79;
const LEFT_W = 45;
const DIV_COL = 45;
const RIGHT_X = 46;
const RIGHT_W = 34;
/** 물줄기 채널: 6글자 × 전각 2칸 = 12칸. */
const WATER_W = 6;
const WATER_COLS = WATER_W * 2;
/** 물줄기가 다 찬 상태(애니메이션 끝). */
export const FLOW_END = 24;

export interface TmCtx {
  lang: Lang;
  repo: ArchiveRepo;
  /** 시스템 날짜(YYYY-MM-DD, KST). 시계의 월·일을 여기서 가져온다. */
  today: string;
  /** 지금 시각(테스트에서 고정). */
  now: () => Date;
}

export type TmModal =
  | null
  | { kind: 'gap'; branch: string; gapIndex: number }
  | { kind: 'print'; printed: number; printing: boolean }
  | { kind: 'help' }
  | { kind: 'whois'; q: string; lines: string[]; scroll: number; typing: boolean }
  | { kind: 'reader'; title: string; lines: string[]; scroll: number };

export interface TmState {
  year: TmYear;
  /** 선택한 가지(가지 목록의 index). */
  cursor: number;
  /** 물줄기 진행(0..FLOW_END). */
  flow: number;
  flowing: boolean;
  /** Web Audio 레트로 사운드(기본 꺼짐). */
  sound: boolean;
  /** 입력 줄을 받는 중(문자 키를 가로채지 않는다). */
  typing: boolean;
  modal: TmModal;
  /** 마지막 동작 안내 한 줄. */
  flash: { ko: string; en: string } | null;
}

export const initialTm = (year: TmYear = 1998, sound = false): TmState => ({
  year,
  cursor: defaultBranchIndex(year),
  flow: FLOW_END,
  flowing: false,
  sound,
  typing: false,
  modal: null,
  flash: null,
});

// ---------------------------------------------------------------- 폭 도우미

/** 화면 폭(ANSI 제외). */
export const w = (text: string) => displayWidth(stripAnsi(text));

/** 폭 기준으로 자르고 남는 칸을 공백으로 채운다(정확히 width칸, ANSI는 폭에서 뺀다). */
export function fit(text: string, width: number): string {
  if (width <= 0) return '';
  const plain = stripAnsi(text);
  const used = displayWidth(plain);
  if (used <= width) return text + ' '.repeat(width - used);
  return padEndToWidth(truncateToWidth(plain, width), width);
}

const pad = (n: number) => ' '.repeat(Math.max(0, n));

// ---------------------------------------------------------------- 물줄기

/** 1998 BBS의 물줄기. `░▒▓█`가 오른쪽으로 흐르고, 다 차면 고정 그라데이션이 된다. */
export function waterRun(kind: 'verified' | 'gap', flow: number, width = WATER_W): string {
  if (kind === 'gap') return '.'.repeat(width * 2);
  const ramp = '░░▒▒▓█';
  if (flow >= FLOW_END) return ramp.slice(0, width).padEnd(width, '█');
  const head = Math.floor((flow / FLOW_END) * (width + 4));
  let out = '';
  for (let i = 0; i < width; i++) {
    const d = head - i;
    out += d >= 0 && d <= 3 ? '▓▒░█'[3 - d]! : ' ';
  }
  return out;
}

// ---------------------------------------------------------------- 시계

/** 연도 연동 시계: 오늘과 같은 월·일, 다른 해. `1998-11-23 18:04:31`. */
export function clockFor(state: TmState, ctx: TmCtx): string {
  const d = ctx.now();
  const [, month = '01', day = '01'] = (ctx.today || '').split('-');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${state.year}-${month}-${day} ${hh}:${mm}:${ss}`;
}

// ---------------------------------------------------------------- 공용 조각

interface Hot {
  row: number;
  start: number;
  end: number;
  key: string;
  cmd: string;
}

function ruleLine(): string {
  return '-'.repeat(RULE_W);
}

/** 두 단 머리글 한 줄. 왼쪽 45칸 + `|` + 오른쪽 34칸. */
function splitRow(left: string, right: string, leftStyle?: (s: string) => string): string {
  const l = fit(left, LEFT_W);
  const r = fit(right, RIGHT_W);
  return (leftStyle ? leftStyle(l) : l) + '|' + r;
}

// ---------------------------------------------------------------- 연도 바

function yearBar(state: TmState, ctx: TmCtx, hot: Hot[]): string {
  const parts: string[] = [];
  let col = 0;
  const put = (text: string) => {
    parts.push(text);
    col += w(text);
  };
  put(' ');
  put(A.b('←'));
  put(' ');
  hot.push({ row: 0, start: 1, end: 3, key: 'LEFT', cmd: 'TUI KEY LEFT' });
  TM_YEARS.forEach((y, i) => {
    if (i) put('---');
    const chip = `[${y}]`;
    const start = col;
    put(y === state.year ? A.r(A.b(chip)) : chip);
    hot.push({ row: 0, start, end: start + displayWidth(chip), key: String(y), cmd: `TUI ${y}` });
  });
  put(' ');
  const arrowStart = col;
  put(A.b('→'));
  hot.push({ row: 0, start: arrowStart, end: arrowStart + 2, key: 'RIGHT', cmd: 'TUI KEY RIGHT' });

  // 오른쪽: 그 해의 생존 카운터. 남는 칸은 공백.
  const counter = textOf(frameFor(state.year).counter, ctx.lang);
  const room = TM_COLS - col - 1;
  return parts.join('') + pad(room - displayWidth(counter)) + A.b(counter) + ' ';
}

function clockRow(state: TmState, ctx: TmCtx): string {
  const snd = state.sound ? ' SND:ON' : ' SND:OFF';
  const right = 8;
  const left = ` ${clockFor(state, ctx)}  KST · ${textOf(frameFor(state.year).note, ctx.lang)}`;
  const room = TM_COLS - right - 2;
  return fit(left, room) + (state.sound ? A.hi(fit(snd, right)) : fit(snd, right)) + ' ';
}

// ---------------------------------------------------------------- 왼쪽: 분열 구조

interface BranchLine {
  text: string;
  /** 선택 표시를 반전할 때 쓰는 순수 글자(색 없음). */
  water: string;
  gap: boolean;
}

function branchLine(branch: TmBranch, state: TmState, ctx: TmCtx): BranchLine {
  const name = nameAt(branch, state.year);
  const gap = branch.kind === 'gap';
  const prefix = gap ? '[GAP] ' : branch.depth === 0 ? ' * ' : '   +- ';
  const nameW = LEFT_W - WATER_COLS - 1 - displayWidth(prefix);
  const water = waterRun(gap ? 'gap' : 'verified', state.flow);
  const text = fit(prefix + truncateToWidth(name, nameW), LEFT_W - WATER_COLS - 1) + ' ' + water;
  return { text, water, gap };
}

function leftPane(state: TmState, ctx: TmCtx, frame: TmFrame, hot: Hot[]): string[] {
  const rows: string[] = [];
  for (let i = 0; i < 15; i++) {
    const b = frame.branches[i];
    if (!b) {
      rows.push(fit('', LEFT_W));
      continue;
    }
    const { text } = branchLine(b, state, ctx);
    const sel = i === state.cursor;
    rows.push(sel ? A.r(A.b(fit(text, LEFT_W))) : text);
    // [GAP] 줄을 누르면 그 구간의 감사 모달이 바로 열린다(선택 + 사유).
    hot.push({ row: 4 + i, start: 0, end: LEFT_W, key: `B${i}`, cmd: b.kind === 'gap' ? `TUI GAP ${b.key}` : `TUI SEL ${i}` });
  }
  return rows;
}

// ---------------------------------------------------------------- 오른쪽: 3겹 이야기

const LAYER_LABEL = [
  { ko: '[1] 사건/현황', en: '[1] what happened' },
  { ko: '[2] 숨은 돈·지분·행위자', en: '[2] money, stakes, actors' },
  { ko: '[3] 2026 파장 & GAP', en: '[3] 2026 fallout & GAP' },
];

function wrapBlock(text: string, budget: number, lang: Lang): string[] {
  const w = RIGHT_W - 2;
  if (budget <= 0) return [];
  const lines = wrapToWidth(text, w);
  const out = lines.slice(0, budget).map((l) => ' ' + fit(l, w));
  if (lines.length > budget && out.length) {
    // 예산을 넘긴 부분은 마지막 줄에 합쳐 잘라 낸다(내용이 사라진 것처럼 보이지 않게).
    out[out.length - 1] = ' ' + fit(truncateToWidth(lines.slice(budget - 1).join(' '), w), w);
  }
  return out;
}

function rightPane(state: TmState, ctx: TmCtx, frame: TmFrame): string[] {
  const b = frame.branches[state.cursor] ?? frame.branches[0];
  const blank = fit('', RIGHT_W);
  if (!b) return Array.from({ length: 15 }, () => blank);
  const lang = ctx.lang;
  const status = [textOf(b.status, lang)];
  for (const e of b.eventIds.slice(0, 1)) {
    const ev = ctx.repo.publicEvent(e);
    if (ev) status.push(`${ev.date} ${lang === 'ko' ? ev.title.ko : ev.title.en}`);
  }
  // 15줄 = 머리글 3 + 사이 빈 줄 2 + 본문 10. 1겹은 최대 4줄, 뒤 겹은 최소 1줄을 남긴다.
  const one = wrapBlock(status.join(' '), 4, lang);
  const two = wrapBlock(b.money.map((f) => textOf(f.text, lang)).join(' '), Math.min(4, 10 - one.length - 1), lang);
  const three = wrapBlock(b.after.map((f) => textOf(f.text, lang)).join(' '), Math.min(4, 10 - one.length - two.length), lang);
  const header = (i: number) => {
    const label = lang === 'ko' ? LAYER_LABEL[i]!.ko : LAYER_LABEL[i]!.en;
    return A.r(A.b(fit(` ${label}`, RIGHT_W)));
  };
  const rows = [header(0), ...one, blank, header(1), ...two, blank, header(2), ...three];
  return rows.slice(0, 15).map((r) => fit(r, RIGHT_W));
}

// ---------------------------------------------------------------- 하단 사료·단축키

function sourceBox(state: TmState, ctx: TmCtx, frame: TmFrame): [string, string] {
  const b = frame.branches[state.cursor] ?? frame.branches[0];
  const ids = b ? sourcesOf(b) : [];
  const id = b?.leadSource && ids.includes(b.leadSource) ? b.leadSource : ids[0] ?? '';
  const src = id ? ctx.repo.source(id) : null;
  const mast = '[서울경제 / Seoul Economic Daily]';
  if (!src) {
    return [fit(`${mast} ${t(ctx.lang, '(source pending)', '(출처 미확인)')}`, RULE_W), fit('', RULE_W)];
  }
  const quote = src.quote
    ? `“${src.quote}”`
    : t(ctx.lang, '(no excerpt stored — open the article)', '(발췌 미저장 · 기사 원문 확인 필요)');
  const head = `${mast} ${src.published_at} 「${src.title}」`;
  if (displayWidth(head) + 1 + displayWidth(id) <= RULE_W) {
    return [fit(head, RULE_W - displayWidth(id) - 1) + ' ' + A.b(id), fit(quote, RULE_W)];
  }
  const room = RULE_W - displayWidth(id) - 1;
  if (displayWidth(quote) <= room) {
    return [fit(head, RULE_W), fit(quote, room) + ' ' + A.b(id)];
  }
  return [fit(head, RULE_W), fit(truncateToWidth(quote, room), room) + ' ' + A.b(id)];
}

interface Shortcut {
  key: string;
  label: { ko: string; en: string };
  cmd: string;
}

const SHORTCUTS: Shortcut[] = [
  { key: 'F1', label: { ko: '도움말', en: 'help' }, cmd: 'TUI KEY F1' },
  { key: 'F3', label: { ko: 'WHOIS검색', en: 'whois' }, cmd: 'TUI KEY F3' },
  { key: 'Enter', label: { ko: '물주기', en: 'water' }, cmd: 'TUI KEY ENTER' },
  { key: 'P', label: { ko: '인쇄', en: 'print' }, cmd: 'TUI KEY P' },
  { key: 'S', label: { ko: '소리', en: 'sound' }, cmd: 'TUI KEY S' },
  { key: 'Space', label: { ko: '2026', en: '2026' }, cmd: 'TUI KEY SPACE' },
  { key: 'Esc', label: { ko: '메뉴', en: 'menu' }, cmd: 'TUI KEY ESC' },
];

/** 단축키 바. 폭에 들어가는 것만 놓는다(좁아도 앞의 여섯은 남는다). */
function shortcutBar(ctx: TmCtx, row: number, hot: Hot[]): string {
  const sepStr = ' · ';
  const sepW = displayWidth(sepStr);
  let out = ' ';
  let col = 1;
  let first = true;
  for (const s of SHORTCUTS) {
    const label = ` ${ctx.lang === 'ko' ? s.label.ko : s.label.en}`;
    const width = displayWidth(s.key) + displayWidth(label);
    const sep = first ? 0 : sepW;
    if (col + sep + width > RULE_W) continue;
    if (!first) {
      out += sepStr;
      col += sepW;
    }
    first = false;
    hot.push({ row, start: col, end: col + width, key: s.key, cmd: s.cmd });
    out += A.b(s.key) + label;
    col += width;
  }
  return out;
}

function statusRow(state: TmState, ctx: TmCtx): string {
  if (state.flash) return A.hi(fit(` ${textOf(state.flash, ctx.lang)}`, RULE_W));
  if (state.typing) return fit(` ${t(ctx.lang, 'Typing a command · Enter runs it · Esc cancels', '명령 입력 중 · Enter 실행 · Esc 취소')}`, RULE_W);
  const base = t(
    ctx.lang,
    '←→ year · ↑↓ branch · click · Enter water · : command line',
    '←→ 연도 · ↑↓ 가지 · 클릭 · Enter 물주기 · : 명령줄',
  );
  return fit(` ${base}`, RULE_W);
}

// ---------------------------------------------------------------- 본문

export interface TmScreen {
  lines: string[];
  hotspots: Hotspot[];
}

export function drawMain(state: TmState, ctx: TmCtx): TmScreen {
  const frame = frameFor(state.year);
  const hot: Hot[] = [];
  const lines: string[] = [];
  lines.push(yearBar(state, ctx, hot));
  lines.push(clockRow(state, ctx));
  lines.push(ruleLine());
  const head = ` ${state.year} ${t(ctx.lang, 'split flow', '분열 흐름')} · ${textOf(frame.counter, ctx.lang)}`;
  const b = frame.branches[state.cursor];
  // 영문 화면에서는 회사 이름만 데이터의 영문 표기를 쓴다(사건·GAP 줄은 한국어 표기 그대로).
  const tail = b
    ? truncateToWidth((ctx.lang === 'en' ? englishNameAt(b, state.year) ?? nameAt(b, state.year) : nameAt(b, state.year)), 24)
    : '';
  const rightHead = ` ${t(ctx.lang, 'hidden story', '숨은 이야기')} > ${tail}`;
  lines.push(splitRow(head, rightHead, (s) => A.r(A.b(s))));
  const left = leftPane(state, ctx, frame, hot);
  const right = rightPane(state, ctx, frame);
  for (let i = 0; i < 15; i++) lines.push((left[i] ?? fit('', LEFT_W)) + '|' + (right[i] ?? fit('', RIGHT_W)));
  lines.push(ruleLine());
  const [l20, l21] = sourceBox(state, ctx, frame);
  lines.push(l20);
  lines.push(l21);
  lines.push(shortcutBar(ctx, 22, hot));
  lines.push(statusRow(state, ctx));
  return { lines, hotspots: hot.map((h) => ({ row: h.row, start: h.start, end: h.end, key: h.key, cmd: h.cmd })) };
}

// ---------------------------------------------------------------- 모달 상자

const BOX = {
  top: (cols: number) => '┌' + '─'.repeat(Math.max(1, (cols - 4) / 2)) + '┐',
  bottom: (cols: number) => '└' + '─'.repeat(Math.max(1, (cols - 4) / 2)) + '┘',
  /** 이중선 상자의 옆면: 바깥 `│` + 안쪽 `│`. */
  body: (content: string, cols: number) => '││' + fit(content, cols - 8) + '││',
  edge: (cols: number, inner: boolean) => (inner ? '│' : ''),
};

/** 이중선(1998 팝업) 상자. 괘선 글자가 모두 전각 2칸이라 폭이 맞는다. */
export function doubleFrame(rows: string[], cols = 72): string[] {
  const out = [BOX.top(cols), '│' + BOX.top(cols - 4) + '│'];
  for (const r of rows) out.push(BOX.body(r, cols));
  out.push('│' + BOX.bottom(cols - 4) + '│', BOX.bottom(cols));
  return out;
}

/** 모달을 화면 가운데 놓는다. 바깥 줄은 빈 줄로 가린다. */
function place(modal: string[], hot: Hot[]): TmScreen {
  const top = Math.max(1, Math.floor((TM_ROWS - modal.length) / 2));
  const lines = Array.from({ length: TM_ROWS }, (_, r) => {
    const m = modal[r - top];
    if (m === undefined) return '';
    const lead = Math.max(0, Math.floor((TM_COLS - w(m)) / 2));
    return pad(lead) + m;
  });
  return { lines, hotspots: hot.map((h) => ({ row: h.row, start: h.start, end: h.end, key: h.key, cmd: h.cmd })) };
}

// ---------------------------------------------------------------- GAP 모달

export function drawGap(state: TmState, ctx: TmCtx): TmScreen {
  const modal = state.modal;
  const frame = frameFor(state.year);
  const b = frame.branches.find((x) => x.key === (modal && modal.kind === 'gap' ? modal.branch : '')) ?? frame.branches[state.cursor];
  if (!b) return drawMain(state, ctx);
  const gaps = (b.gapIds ?? []).map((id) => ctx.repo.group.gaps.find((g) => g.id === id)).filter(Boolean);
  const idx = modal && modal.kind === 'gap' ? Math.min(modal.gapIndex, Math.max(0, gaps.length - 1)) : 0;
  const gap = gaps[idx];
  const rows: string[] = [];
  rows.push(A.hi(fit(` [GAP] ${gap ? gap.id : 'gap'}`, 64)));
  rows.push('');
  if (gap) {
    rows.push(fit(` ${t(ctx.lang, 'subject', '항목')}  ${textOf(gap.subject, ctx.lang)}`, 64));
    rows.push(fit(` ${t(ctx.lang, 'why not verified', '미확인 사유')}`, 64));
    for (const l of wrapToWidth(textOf(gap.why, ctx.lang), 60).slice(0, 4)) rows.push(fit(`   ${l}`, 64));
    if (gap.searchHints.length) {
      rows.push(fit(` ${t(ctx.lang, 'archive search terms (hints, not facts)', '검색어(사실 아님)')}`, 64));
      rows.push(fit(`   ${gap.searchHints.slice(0, 2).join(' / ')}`, 64));
    }
  } else {
    rows.push(fit(` ${t(ctx.lang, 'no gap record on this branch', '이 가지에 기록된 미확인 항목이 없습니다')}`, 64));
  }
  rows.push('');
  const ids = sourcesOf(b);
  rows.push(A.b(fit(` ${t(ctx.lang, 'sources collected', '수집된 출처 ID')} ${ids.length}`, 64)));
  for (const l of wrapToWidth(ids.join(' · '), 60).slice(0, 2)) rows.push(fit(`   ${l}`, 64));
  rows.push('');
  const navHint =
    gaps.length > 1
      ? t(ctx.lang, ` Esc close · N next gap (${idx + 1}/${gaps.length})`, ` Esc 닫기 · N 다음 GAP (${idx + 1}/${gaps.length})`)
      : t(ctx.lang, ' Esc close', ' Esc 닫기');
  rows.push(A.d(fit(navHint, 64)));
  const mod = doubleFrame(rows, 72);
  const hot: Hot[] = [];
  const top = Math.max(1, Math.floor((TM_ROWS - mod.length) / 2));
  // 상자: 위 테두리 2줄 + 내용 … + 아래 테두리 2줄. 내용의 마지막 줄이 Esc 줄이다.
  const lastContent = top + mod.length - 3;
  hot.push({ row: lastContent, start: 4, end: 76, key: 'ESC', cmd: 'TUI KEY ESC' });
  return place(mod, hot);
}

// ---------------------------------------------------------------- 도움말 모달

export function drawHelp(state: TmState, ctx: TmCtx): TmScreen {
  const ko = ctx.lang === 'ko';
  const rows: string[] = [];
  rows.push(A.hi(fit(ko ? ' ATLAS-98 TIMEMACHINE · 키 도움말' : ' ATLAS-98 TIMEMACHINE · keys', 64)));
  rows.push('');
  const items: [string, string][] = ko
    ? [
        ['← →', '연도 바 이동 (1998 → 2026)'],
        ['↑ ↓', '분열 구조의 가지 선택'],
        ['Enter', '선택한 해의 물줄기 다시 흘리기'],
        ['P', '도트 프린터로 보고서 인쇄 · TXT 저장'],
        ['S', '레트로 사운드 켜기/끄기 (기본 꺼짐)'],
        ['Space', '2026 시점으로 바로 이동'],
        ['F1 / F3', '도움말 / WHOIS 회사 검색'],
        [':', '명령줄 (WHOIS · TRACE · SOURCE · GO · MENU)'],
        ['Esc', '모달 닫기 · 타임머신에서 나가기'],
      ]
    : [
        ['← →', 'move the year bar (1998 → 2026)'],
        ['↑ ↓', 'select a branch of the split'],
        ['Enter', 'let the water flow again'],
        ['P', 'dot-printer report · save TXT'],
        ['S', 'retro sound on/off (off by default)'],
        ['Space', 'jump to 2026'],
        ['F1 / F3', 'help / WHOIS company search'],
        [':', 'command line (WHOIS · TRACE · SOURCE · GO · MENU)'],
        ['Esc', 'close a modal · leave the time machine'],
      ];
  for (const [k, v] of items) rows.push(A.b(fit(` ${k}`, 12)) + fit(v, 52));
  rows.push('');
  rows.push(A.d(fit(ko ? ' 데이터: 서울경제 기사 56건 · 사건 62건 · 미확인 21건' : ' data: 56 articles · 62 events · 21 gaps', 64)));
  const mod = doubleFrame(rows, 72);
  return place(mod, []);
}

// ---------------------------------------------------------------- 출력 모달

export function drawPrint(state: TmState, ctx: TmCtx, report: string[]): TmScreen {
  const total = report.length;
  const printed = state.modal && state.modal.kind === 'print' ? Math.min(state.modal.printed, total) : total;
  const bodyRows = 14;
  const start = Math.max(0, printed - bodyRows);
  const rows: string[] = [];
  const head = ` [도트 프린터] ATLAS-98 · 9PIN · ${printed}/${total}`;
  rows.push(A.hi(fit(ctx.lang === 'ko' ? head : ` [dot printer] ATLAS-98 · 9PIN · ${printed}/${total}`, 64)));
  rows.push(A.d(fit(' ' + '='.repeat(62), 64)));
  for (let i = 0; i < bodyRows; i++) {
    const idx = start + i;
    const line = idx < printed ? report[idx] ?? '' : '';
    const mark = idx === printed && printed < total ? '>' : ' ';
    rows.push(fit(mark + line.replace(/\t/g, '  '), 64));
  }
  rows.push(A.d(fit(' ' + '='.repeat(62), 64)));
  const saveLabel = ctx.lang === 'ko' ? '[TXT 저장]' : '[save TXT]';
  const closeLabel = ctx.lang === 'ko' ? '[Esc 닫기]' : '[Esc close]';
  const prefix = printed < total ? (ctx.lang === 'ko' ? ' 인쇄 중…  ' : ' printing…  ') : ' ';
  const footer = A.b(fit(prefix + saveLabel + ' · ' + closeLabel, 64));
  rows.push(footer);
  const mod = doubleFrame(rows, 72);
  const top = Math.max(1, Math.floor((TM_ROWS - mod.length) / 2));
  const footerRow = top + mod.length - 3;
  const lead = Math.max(0, Math.floor((TM_COLS - 72) / 2));
  const inner = lead + 4;
  const saveStart = inner + displayWidth(prefix);
  const closeStart = saveStart + displayWidth(saveLabel) + displayWidth(' · ');
  const hot: Hot[] = [
    { row: footerRow, start: saveStart, end: saveStart + displayWidth(saveLabel), key: 'SAVE', cmd: 'TUI SAVE TXT' },
    { row: footerRow, start: closeStart, end: closeStart + displayWidth(closeLabel), key: 'ESC', cmd: 'TUI KEY ESC' },
  ];
  return place(mod, hot);
}

// ---------------------------------------------------------------- 읽기·검색 모달

export function drawReader(state: TmState, ctx: TmCtx): TmScreen {
  const m = state.modal;
  if (!m || (m.kind !== 'reader' && m.kind !== 'whois')) return drawMain(state, ctx);
  const rows = m.kind === 'whois' ? m.lines : m.lines;
  const title = m.kind === 'whois' ? `${ctx.lang === 'ko' ? 'WHOIS 검색' : 'WHOIS search'}: ${m.q}` : m.title;
  const body = 15;
  const lines = rows.map((l) => l.replace(/\s+$/, ''));
  const start = Math.max(0, Math.min(m.scroll, Math.max(0, lines.length - body)));
  const out: string[] = [];
  out.push(A.hi(fit(` ${title}`, 64)));
  out.push(A.d(fit(' ' + '-'.repeat(62), 64)));
  for (let i = 0; i < body; i++) out.push(fit(' ' + (lines[start + i] ?? ''), 64));
  out.push(A.d(fit(' ' + '-'.repeat(62), 64)));
  const more = lines.length > body ? ` ${start + body}/${lines.length}` : '';
  out.push(A.b(fit(` [Esc 닫기]${more} ${ctx.lang === 'ko' ? '· ↑↓ 넘기기' : '· ↑↓ scroll'}`, 64)));
  return place(doubleFrame(out, 72), []);
}
