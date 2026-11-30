/**
 * 터미널 세션 = 80×25 그리드 + 입력 줄 편집 + 명령 기록 + 출력 대기열 + 쪽 넘기기 + 번호 선택.
 * DOM이 없다. 웹 화면, 스냅샷 테스트, 이후 SSH/telnet이 같은 세션을 쓴다.
 *
 * - 명령 해석·실행은 동기로 바로 끝난다(조회 300ms 기준). 결과 글자는 대기열에 들어간다.
 * - 2400bps 모드: 화면이 pump()로 초당 240자(8N1 = 글자당 10비트)씩 꺼내 쓴다.
 *   FAST 모드거나 아무 키나 누르면 남은 글자를 한 번에 쓴다. 스피너는 없다.
 * - 한 화면(내용 23줄)을 넘는 출력은 쪽으로 나눈다. [N]다음 [P]이전 [Q]그만.
 * - 목록을 낸 명령 뒤에는 번호만 입력해 그 항목을 실행할 수 있다.
 * - 1998 타임머신 TUI가 열려 있으면(`tm`) 그 화면이 주인이다: 키와 클릭이 `TUI ...` 한 줄로
 *   바뀌어 엔진을 지나고, 출력은 대기열을 거치지 않고 즉시 그린다(60ms 애니메이션).
 */
import type { Lang } from '@/lib/types';
import type { ArchiveRepo } from '@/lib/archive/repo';
import { sanitizeForGrid } from '@/lib/text/cp949';
import { displayWidth } from '@/lib/text/width';
import { COLS, Grid, ROWS } from './grid';
import { fkeyCommand, frameBytes, FRAME_OFF, type FKey } from './frame';
import { AnsiWriter, isVisibleToken, stripAnsi, tokenize } from './ansi';
import { runCommand, welcome, type Effect } from './engine';
import { parse } from './parser';
import { todayKst } from '@/lib/lineage/dates';
import type { Hotspot, TmState } from '@/lib/timemachine/screen';

export const PROMPT = 'ATLAS> ';
/** 입력은 프롬프트 뒤 한 줄 안에서만 편집한다. */
export const INPUT_MAX_WIDTH = COLS - PROMPT.length - 1;
/** 한 쪽에 들어가는 내용 줄 수: 25줄 중 명령 줄 1, 쪽 안내 1을 뺀다. */
export const PAGE_LINES = ROWS - 2;
/** 화면 틀(상태줄·기능키 줄)이 있을 때 한 쪽 줄 수: 두 줄을 더 뺀다(spec 06 요구 3.4). */
export const PAGE_LINES_FRAMED = ROWS - 4;
/** 대기열 안의 표시: 여기까지 쓰였을 때 화면 틀을 다시 그린다(보이는 글자가 아니다). */
const FRAME_TOKEN = '\x1b]atlas-frame\x07';
export const BPS = 2400;
/** 8N1 직렬 전송: 글자당 10비트 */
export const CPS = BPS / 10;

/** 접속 장면. wait는 2400bps 모드에서 다음 줄 전까지 기다리는 시간(ms). */
export const HANDSHAKE: { text: string; wait: number }[] = [
  { text: 'ATZ', wait: 260 },
  { text: 'OK', wait: 200 },
  { text: 'ATDT 1998', wait: 700 },
  { text: 'CONNECT 2400', wait: 350 },
];

export interface SessionOptions {
  lang?: Lang;
  repo?: ArchiveRepo;
  now?: () => number;
  fast?: boolean;
  /** 1행 상태줄과 25행 기능키 줄을 그린다(spec 06). 끄면 25줄 전체가 내용이다. */
  frame?: boolean;
}

export interface SubmitResult {
  command: string;
  /** 번호 선택으로 실제 실행한 명령(번호가 아니면 command와 같다) */
  ran: string;
  effects: Effect[];
  /** 해석 + 실행 + 대기열 채우기에 걸린 시간(ms). 첫 글자는 이 시간 뒤 바로 나온다. */
  ms: number;
  /** 이번 출력 전체의 보이는 글자(화면 읽기 프로그램용, 쪽 나눔 전) */
  text: string;
  pages: number;
}

interface Pager {
  pages: string[][];
  index: number;
}

export class TerminalSession {
  readonly grid = new Grid();
  lang: Lang;
  repo: ArchiveRepo | undefined;
  fast: boolean;
  input = '';
  history: string[] = [];
  menu: string[] | null = null;
  pager: Pager | null = null;
  /** 열려 있는 1998 타임머신 TUI 상태. null이면 꺼짐. */
  tm: TmState | null = null;
  /** 타임머신 사운드 설정(화면 사이를 오가도 유지). */
  tmSound = false;
  /** 타임머신 화면의 클릭 영역. 마우스 클릭이 이 명령을 실행한다. */
  tmHot: Hotspot[] = [];
  private histIdx = -1;
  private now: () => number;
  private queue: string[] = [];
  private head = 0;
  private writer: AnsiWriter;
  /** 화면 틀을 그리는가(spec 06). setFrame()으로 바꾼다. */
  frame: boolean;
  private startedAt: number;
  /** 방금 누른 기능키. 틀을 한 번 그린 뒤 비운다. */
  private pressed: FKey | null = null;

  constructor(opts: SessionOptions = {}) {
    this.lang = opts.lang ?? 'en';
    this.repo = opts.repo;
    this.now = opts.now ?? Date.now;
    this.fast = opts.fast ?? false;
    this.frame = opts.frame ?? false;
    this.startedAt = this.now();
    this.writer = new AnsiWriter(this.grid);
  }

  /** 한 쪽에 들어가는 내용 줄 수. */
  get pageLines(): number {
    return this.frame ? PAGE_LINES_FRAMED : PAGE_LINES;
  }

  // ---------------------------------------------------------------- 화면 틀(spec 06)

  /**
   * 상태줄과 기능키 줄을 지금 상태로 그린다. 대기열을 거치지 않는다(2400bps에서도 틀은 바로 바뀐다).
   * 타임머신 TUI가 열려 있으면 그리지 않는다. 그린 뒤 커서가 영역 밖이면 영역 맨 위로 옮긴다.
   */
  private drawFrame(): void {
    if (!this.frame || this.tm) return;
    const bytes = frameBytes({ fast: this.fast, elapsedMs: this.now() - this.startedAt, pressed: this.pressed }, this.lang);
    for (const tok of tokenize(bytes)) this.writer.feed(tok);
    const g = this.grid;
    if (g.row < g.top || g.row > g.bottom) g.moveTo(g.top, 0);
  }

  /**
   * 틀을 켜거나 끈다(웹의 단말기 VER 3 전환). 바뀌면 화면을 비우고 주메뉴부터 다시 그린다:
   * 틀을 켜면 1행·25행에 있던 글자가 덮이므로, 반쯤 남은 화면을 두지 않는다.
   */
  setFrame(on: boolean, today: string): void {
    if (on === this.frame) return;
    this.queue = [];
    this.head = 0;
    this.pager = null;
    if (!on) this.writer.feed(FRAME_OFF);
    this.frame = on;
    this.grid.clear();
    if (this.tm) return; // 타임머신이 열려 있으면 닫힐 때 틀이 그려진다
    this.boot(today);
  }

  /** 틀을 걷는다(스크롤 영역을 화면 전체로). 타임머신 TUI가 25줄을 다 쓸 때. */
  private dropFrame(): void {
    if (!this.frame) return;
    this.writer.feed(FRAME_OFF);
  }

  /**
   * 기능키 하나(spec 06 요구 4). 그 칸을 한 번 반전해 그리고, 키의 명령을 실행한다.
   * F2는 속도만 바꾼다(null). 타임머신이 열려 있으면 틀이 없으므로 명령만 실행한다.
   */
  pressKey(k: FKey): SubmitResult | null {
    this.pressed = k;
    this.drawFrame();
    this.pressed = null;
    const cmd = fkeyCommand(k, this.lang);
    if (cmd === null) {
      this.setFast(!this.fast);
      return null;
    }
    return this.enter(cmd);
  }

  // ---------------------------------------------------------------- 출력 대기열

  /** 아직 화면에 쓰지 않은 글자가 있는가 */
  get busy(): boolean {
    return this.head < this.queue.length;
  }

  private enqueue(text: string): void {
    for (const tok of tokenize(text)) this.queue.push(tok);
  }

  private enqueueLines(lines: string[]): void {
    for (const l of lines) this.enqueue(`${l}\x1b[0m\n`);
  }

  /** 보이는 글자를 최대 n개 쓴다. 남은 것이 있으면 true. */
  pump(n: number): boolean {
    let left = Math.max(0, Math.floor(n));
    while (this.head < this.queue.length) {
      const tok = this.queue[this.head]!;
      if (tok === FRAME_TOKEN) {
        this.head++;
        this.drawFrame();
        continue;
      }
      if (isVisibleToken(tok)) {
        if (left === 0) break;
        left--;
      }
      this.writer.feed(tok);
      this.head++;
    }
    if (this.head >= this.queue.length) {
      this.queue = [];
      this.head = 0;
      return false;
    }
    return true;
  }

  /** 남은 글자를 모두 쓴다(SKIP). */
  flushAll(): void {
    this.pump(Number.MAX_SAFE_INTEGER);
  }

  /** 2400bps 모드에서 남은 글자를 다 쓰는 데 걸리는 시간(ms). */
  pendingMs(): number {
    let n = 0;
    for (let i = this.head; i < this.queue.length; i++) if (isVisibleToken(this.queue[i]!)) n++;
    return (n / CPS) * 1000;
  }

  setFast(fast: boolean): void {
    this.fast = fast;
    if (fast) this.flushAll();
    this.drawFrame();
  }

  // ---------------------------------------------------------------- 화면 흐름

  boot(today: string): void {
    this.drawFrame();
    const w = welcome(this.lang, COLS, today, this.repo);
    this.menu = w.menu ?? null;
    this.enqueueLines(w.lines);
    this.prompt();
    if (this.fast) this.flushAll();
  }

  prompt(): void {
    // 프롬프트가 화면에 나올 때 틀을 다시 그린다: 접속 시간이 이때만 움직이고, 누른 키 반전이 풀린다.
    if (this.frame) this.queue.push(FRAME_TOKEN);
    this.enqueue(`\x1b[1m${PROMPT}\x1b[22m`);
  }

  // ---------------------------------------------------------------- 타임머신 TUI

  /** 타임머신 화면 24줄 + 프롬프트를 대기열 없이 바로 그린다. */
  private paintTm(lines: string[]): void {
    this.queue = [];
    this.head = 0;
    this.pager = null;
    this.dropFrame();
    this.grid.clear();
    for (const l of lines) {
      for (const tok of tokenize(`${l}\x1b[0m\n`)) this.writer.feed(tok);
    }
    this.prompt();
  }

  /**
   * 타임머신 키 하나. 키는 모두 `TUI KEY <키>` 한 줄로 바뀌어 엔진을 지난다
   * (마우스 클릭의 hotspot cmd와 같은 길). 기록(history)에는 남기지 않는다.
   */
  tmKey(key: string): SubmitResult {
    return this.tmRun(`TUI KEY ${key}`);
  }

  /** 타임머신 명령줄(=hotspot cmd) 실행. */
  tmCommand(cmd: string): SubmitResult {
    return this.tmRun(cmd);
  }

  private tmRun(line: string): SubmitResult {
    const t0 = performance.now();
    const wasTm = this.tm !== null;
    const out = runCommand(line, {
      lang: this.lang,
      cols: COLS,
      repo: this.repo,
      now: this.now,
      // 오늘 날짜도 같은 시계에서 가져온다. 실제 시계를 쓰면 하루만 지나도 화면이 달라져 테스트가 깨진다.
      today: todayKst(new Date(this.now())),
      tm: this.tm,
      tmSound: this.tmSound,
    });
    for (const e of out.effects) {
      if (e.type === 'clear') this.grid.clear();
      if (e.type === 'lang') this.lang = e.lang;
      if (e.type === 'sound-state') this.tmSound = e.on;
    }
    if (out.effects.some((e) => e.type === 'clear' || e.type === 'lang')) this.drawFrame();
    if (out.tm !== undefined) this.tm = out.tm;
    this.tmHot = out.hotspots ?? [];
    if (out.menu) this.menu = out.menu;
    if (this.tm) this.paintTm(out.lines);
    else {
      if (wasTm) {
        this.grid.clear();
        this.drawFrame();
      }
      this.show(out.lines);
      if (wasTm || this.fast) this.flushAll();
    }
    return {
      command: line,
      ran: line,
      effects: out.effects,
      ms: performance.now() - t0,
      text: out.lines.map(stripAnsi).join('\n'),
      pages: 1,
    };
  }

  private pagerPrompt(): void {
    const p = this.pager!;
    const ko = this.lang === 'ko';
    const last = p.index === p.pages.length - 1;
    const pos = `${p.index + 1}/${p.pages.length}`;
    const keys = last
      ? ko
        ? '끝  [P]이전  [Q]닫기'
        : 'END  [P]rev  [Q]uit'
      : ko
        ? '[N]다음  [P]이전  [Q]그만'
        : '[N]ext  [P]rev  [Q]uit';
    // 쪽 안내도 프롬프트와 같다: 여기서 틀을 다시 그린다(시계, 누른 키 반전 풀기).
    if (this.frame) this.queue.push(FRAME_TOKEN);
    this.enqueue(`\x1b[7m -- ${pos}  ${keys} -- \x1b[27m`);
  }

  private showPage(i: number, erasePrompt: boolean): void {
    const p = this.pager!;
    p.index = Math.max(0, Math.min(p.pages.length - 1, i));
    if (erasePrompt) {
      this.flushAll();
      this.grid.carriageReturn();
      this.grid.clearToEol();
    }
    this.enqueueLines(p.pages[p.index]!);
    this.pagerPrompt();
    if (this.fast) this.flushAll();
  }

  private closePager(): void {
    this.flushAll();
    this.pager = null;
    // 쪽 안내 줄을 지우고 그 자리에 프롬프트를 낸다(전각 반쪽이 남지 않게 줄 전체를 지운다).
    this.grid.carriageReturn();
    this.grid.clearToEol();
    this.prompt();
    if (this.fast) this.flushAll();
  }

  private show(lines: string[]): number {
    if (lines.length <= this.pageLines) {
      this.pager = null;
      this.enqueueLines(lines);
      this.prompt();
      return 1;
    }
    const pages: string[][] = [];
    for (let i = 0; i < lines.length; i += this.pageLines) pages.push(lines.slice(i, i + this.pageLines));
    this.pager = { pages, index: 0 };
    this.showPage(0, false);
    return pages.length;
  }

  /**
   * 한 키 입력. 쪽 넘기기 중이면 N/P/Q/Enter/Space를 여기서 처리하고 true를 돌려준다.
   * 그 밖의 글자는 쪽 넘기기를 닫고 새 입력 줄에 넣는다.
   */
  key(k: string): boolean {
    // 타임머신 화면이 열려 있으면 모든 키가 그 화면의 키다.
    if (this.tm) {
      this.tmKey(k);
      return true;
    }
    if (this.busy) {
      this.flushAll();
      return true;
    }
    if (!this.pager) return false;
    const p = this.pager;
    const last = p.index === p.pages.length - 1;
    const low = k.length === 1 ? k.toLowerCase() : k;
    if (low === 'n' || low === ' ' || low === 'Enter' || low === 'PageDown') {
      if (last) this.closePager();
      else this.showPage(p.index + 1, true);
      return true;
    }
    if (low === 'p' || low === 'PageUp') {
      if (p.index > 0) this.showPage(p.index - 1, true);
      return true;
    }
    if (low === 'q' || low === 'Escape') {
      this.closePager();
      return true;
    }
    if (k.length === 1) {
      this.closePager();
      this.type(k);
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- 입력 줄

  /** 글자를 입력 줄에 더한다. 아직 나오는 중인 출력이 있으면 먼저 다 쓴다. */
  type(text: string): void {
    if (this.busy) this.flushAll();
    if (this.pager) this.closePager();
    const clean = sanitizeForGrid(text).replace(/[\r\n\b]/g, '');
    let add = '';
    for (const ch of clean) {
      if (displayWidth(this.input + add + ch) > INPUT_MAX_WIDTH) break;
      add += ch;
    }
    if (!add) return;
    this.input += add;
    this.grid.write(add);
  }

  backspace(): void {
    if (this.busy) return this.flushAll();
    const chars = Array.from(this.input);
    if (!chars.length) return;
    chars.pop();
    this.input = chars.join('');
    this.grid.backspace();
  }

  private replaceInput(next: string): void {
    while (this.input) this.backspace();
    this.type(next);
  }

  historyUp(): void {
    const h = this.history;
    if (!h.length) return;
    this.histIdx = this.histIdx < 0 ? h.length - 1 : Math.max(0, this.histIdx - 1);
    this.replaceInput(h[this.histIdx]!);
  }

  historyDown(): void {
    const h = this.history;
    if (this.histIdx < 0) return;
    this.histIdx++;
    if (this.histIdx >= h.length) {
      this.histIdx = -1;
      this.replaceInput('');
      return;
    }
    this.replaceInput(h[this.histIdx]!);
  }

  /** 지금 입력 줄을 실행한다. 결과는 대기열에 들어가고, FAST면 바로 쓰인다. */
  submit(): SubmitResult {
    const t0 = performance.now();
    if (this.busy) this.flushAll();
    if (this.pager) {
      this.flushAll();
      this.pager = null;
    }
    const command = this.input;
    this.input = '';
    this.histIdx = -1;
    if (command.trim()) {
      this.history.push(command);
      if (this.history.length > 100) this.history.shift();
    }
    this.grid.newline();
    const parsed = parse(command);
    let ran = command;
    if (parsed.kind === 'NUMBER' && this.menu && this.menu[parsed.n - 1]) ran = this.menu[parsed.n - 1]!;
    // 타임머신 안에서 친 명령은 그 화면의 명령줄로 해석한다: 결과는 읽기 모달(F3 검색은 WHOIS).
    if (this.tm && command.trim() && !/^tui\b/i.test(command.trim())) {
      ran = this.tm.modal?.kind === 'whois' && this.tm.modal.typing ? `TUI WHOIS ${command.trim()}` : `TUI CMD ${command}`;
    }
    const input = { lang: this.lang, cols: COLS, repo: this.repo, now: this.now, today: todayKst(new Date(this.now())), tm: this.tm, tmSound: this.tmSound };
    const wasTm = this.tm !== null;
    const out = runCommand(ran, input);
    if (out.tm !== undefined) this.tm = out.tm;
    this.tmHot = out.hotspots ?? [];
    for (const e of out.effects) {
      if (e.type === 'clear') this.grid.clear();
      if (e.type === 'lang') this.lang = e.lang;
      if (e.type === 'speed') this.fast = e.fast ?? !this.fast;
      if (e.type === 'sound-state') this.tmSound = e.on;
    }
    if (out.effects.some((e) => e.type === 'clear' || e.type === 'lang' || e.type === 'speed')) this.drawFrame();
    // 목록이 아닌 출력은 앞 목록을 그대로 둔다(번호 선택이 이어지게). 새 목록이 오면 바꾼다.
    if (out.menu) this.menu = out.menu;
    else if (parsed.kind !== 'NUMBER' && parsed.kind !== 'EMPTY' && parsed.kind !== 'PAGE') this.menu = null;
    // 타임머신은 24줄 전체를 스스로 그린다: 쪽 넘기기·2400bps 대기열을 거치지 않는다.
    let pages = 1;
    if (this.tm) this.paintTm(out.lines);
    else {
      // 타임머신에서 나오면 화면을 비우고 메뉴를 위에서부터 바로 그린다(화면 전환은 즉시).
      if (wasTm) {
        this.grid.clear();
        this.drawFrame();
        pages = this.show(out.lines);
        this.flushAll();
      } else pages = this.show(out.lines);
    }
    const ms = performance.now() - t0;
    if (this.fast) this.flushAll();
    return { command, ran, effects: out.effects, ms, text: out.lines.map(stripAnsi).join('\n'), pages };
  }

  /** 프롬프트 줄을 지우고 안내 줄을 쓴 뒤 프롬프트를 다시 낸다(BBS 알림용). */
  notice(lines: string[]): void {
    this.flushAll();
    this.grid.carriageReturn();
    this.grid.clearToEol();
    this.enqueueLines(lines);
    this.prompt();
    if (this.fast) this.flushAll();
  }

  /** 줄을 출력 대기열에 넣는다(접속 장면 등). FAST면 바로 쓴다. */
  print(lines: string[]): void {
    this.enqueueLines(lines);
    if (this.fast) this.flushAll();
  }

  /** 입력 + 실행. 출력은 지금 속도(2400bps 또는 FAST)대로 나온다(빠른 명령 버튼용). */
  enter(line: string): SubmitResult {
    if (this.busy) this.flushAll();
    if (this.pager) this.closePager();
    this.replaceInput('');
    this.type(line);
    return this.submit();
  }

  /** 입력 + 실행 + 출력 모두 쓰기(테스트용). */
  run(line: string): SubmitResult {
    const r = this.enter(line);
    this.flushAll();
    return r;
  }
}
