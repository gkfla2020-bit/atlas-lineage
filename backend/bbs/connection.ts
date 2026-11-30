/**
 * BBS 접속 하나 = TerminalSession 하나 + VT 출력기 + 키 해석기.
 * SSH와 telnet이 함께 쓴다(웹 화면과 같은 세션·명령·그리드). 전송 방식은 write/close만 안다.
 *
 * - 2400bps 연출이 기본이다. F2 또는 SPEED FAST로 끄고, 출력 중 아무 키 = 바로 다 쓰기.
 * - 10분 동안 입력이 없으면 끊는다. 입력은 초당 4KB까지만 받는다.
 */
import type { Lang } from '@/lib/types';
import type { ArchiveRepo } from '@/lib/archive/repo';
import { todayKst } from '@/lib/lineage/dates';
import { CPS, HANDSHAKE, TerminalSession, type SubmitResult } from '@/lib/terminal/session';
import { charsDue } from '@/lib/terminal/stream';
import { KeyDecoder, type Key } from '@/lib/terminal/keys';
import { VtRenderer } from '@/lib/terminal/vt';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fullTextLines, type FullTextLike } from '@/lib/archive/fulltext-lines';
import { DEFAULT_LIMITS } from './limits';

/** tools/fetch-fulltext.ts가 쓰는 곳(git 무시). 웹 배포판과 같은 파일을 읽는다. */
const FULLTEXT_DIR = resolve(process.cwd(), 'frontend/public/fulltext');
export const IDLE_MS = DEFAULT_LIMITS.idleMs;
export const INPUT_BYTES_PER_SEC = 4096;
const TICK_MS = 40;

export interface TimerScheduler {
  setTimeout(handler: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

const SYSTEM_TIMERS: TimerScheduler = {
  setTimeout: (handler, ms) => setTimeout(handler, ms),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface ConnectionOptions {
  repo?: ArchiveRepo;
  lang?: Lang;
  fast?: boolean;
  /** 2026 화면 주소(웹). TO 2026을 치면 안내한다. */
  webUrl?: string;
  /** 1행 상태줄과 25행 기능키 줄(spec 06). 기본은 켬. */
  frame?: boolean;
  transport: 'ssh' | 'telnet' | 'test';
  now?: () => number;
  beforeShellMs?: number;
  sessionMs?: number;
  idleMs?: number;
  timers?: TimerScheduler;
}

export class BbsConnection {
  readonly session: TerminalSession;
  private vt = new VtRenderer();
  private keys = new KeyDecoder();
  private timer: ReturnType<typeof setInterval> | null = null;
  private idle: unknown | null = null;
  private total: unknown | null = null;
  private ended = false;
  private last = Date.now();
  private carry = 0;
  private closing = false;
  private budget = INPUT_BYTES_PER_SEC;
  private budgetAt = Date.now();
  private sizeWarned = false;

  constructor(
    private write: (s: string) => void,
    private end: () => void,
    private opts: ConnectionOptions,
  ) {
    this.session = new TerminalSession({ repo: opts.repo, lang: opts.lang ?? 'en', fast: opts.fast ?? false, now: opts.now, frame: opts.frame ?? true });
  }

  start(): void {
    const s = this.session;
    s.print(HANDSHAKE.map((h) => (h.text.startsWith('CONNECT') ? `\x1b[1m${h.text}\x1b[22m` : h.text)).concat(['']));
    s.boot(todayKst());
    this.flushScreen();
    this.timer = setInterval(() => this.tick(), TICK_MS);
    const timers = this.opts.timers ?? SYSTEM_TIMERS;
    this.total = timers.setTimeout(() => this.close(), this.opts.sessionMs ?? DEFAULT_LIMITS.sessionMs);
    this.bumpIdle();
  }

  /** 접속자가 창 크기를 알려 왔을 때. 80×25보다 작으면 한 번 알린다(그리드는 80×25 고정). */
  resize(cols: number, rows: number): void {
    this.vt.invalidate();
    if (!this.sizeWarned && (cols < 80 || rows < 25) && cols > 0 && rows > 0) {
      this.sizeWarned = true;
      this.write(`\r\n\x1b[7m This terminal is 80x25; your window is ${cols}x${rows}. Please enlarge it. \x1b[0m\r\n`);
    }
    this.flushScreen();
  }

  input(chunk: string): void {
    if (this.closing) return;
    const now = Date.now();
    this.budget = Math.min(INPUT_BYTES_PER_SEC, this.budget + ((now - this.budgetAt) / 1000) * INPUT_BYTES_PER_SEC);
    this.budgetAt = now;
    if (chunk.length > this.budget) chunk = chunk.slice(0, Math.max(0, Math.floor(this.budget)));
    this.budget -= chunk.length;
    if (!chunk) return;
    this.bumpIdle();
    for (const k of this.keys.feed(chunk)) this.key(k);
    this.flushScreen();
  }

  private key(k: Key): void {
    const s = this.session;
    if (k.k === 'fkey') {
      // 기능키(spec 06 요구 4.2): 웹과 같은 명령. F2는 속도만 바꾼다. 타임머신 TUI 안에서는 그 화면의 키가 아니다.
      if (k.key === 'F2') {
        s.setFast(!s.fast);
        return;
      }
      if (s.tm) return;
      if (s.busy) s.flushAll();
      const r = s.pressKey(k.key);
      if (r) this.afterRun(r);
      return;
    }
    if (s.busy) {
      s.flushAll(); // 출력 중 아무 키 = 건너뛰기
      return;
    }
    if (s.pager) {
      const map: Partial<Record<Key['k'], string>> = { enter: 'Enter', pgup: 'PageUp', pgdn: 'PageDown', esc: 'Escape' };
      if (k.k === 'text') {
        // 쪽 넘기기 키는 쪽이 열려 있는 동안만 쓴다. 쪽이 닫히면 남은 글자는 입력 줄로 간다
        // (한 번에 온 'BYE'가 첫 글자만 남고 사라지지 않게).
        const chars = [...k.text];
        let i = 0;
        while (i < chars.length && s.pager) s.key(chars[i++]!);
        if (i < chars.length) s.type(chars.slice(i).join(''));
        return;
      }
      if (map[k.k]) {
        s.key(map[k.k]!);
        return;
      }
    }
    switch (k.k) {
      case 'text':
        s.type(k.text);
        break;
      case 'backspace':
        s.backspace();
        break;
      case 'up':
        s.historyUp();
        break;
      case 'down':
        s.historyDown();
        break;
      case 'pgup':
        s.grid.scrollView(12);
        break;
      case 'pgdn':
        s.grid.scrollView(-12);
        break;
      case 'ctrl-l':
        s.grid.clear();
        s.prompt();
        s.flushAll();
        break;
      case 'ctrl-c':
        s.type('');
        while (s.input) s.backspace();
        break;
      case 'ctrl-d':
        this.hangup();
        break;
      case 'enter':
        this.afterRun(s.submit());
        break;
      default:
        break;
    }
  }

  /** 명령 실행 뒤 접속 쪽에서 처리할 효과(웹 전용 화면 안내, 기사 전문, 접속 끊기). */
  private afterRun(r: SubmitResult): void {
    const s = this.session;
    for (const e of r.effects) {
      if (e.type === 'mode') {
        const url = this.opts.webUrl;
        s.notice([
          ' The 2026 knowledge graph needs a browser.',
          url ? ` Open ${url} and type TO 2026 there.` : ' Open the web app and type TO 2026 there.',
        ]);
      }
      if (e.type === 'fulltext') this.printFullText(e.sourceId, e.withTitle === true);
      if (e.type === 'dial') s.notice([' \x1b[1mCONNECT 2400\x1b[22m']);
      if (e.type === 'bye') this.hangup();
    }
  }

  /** 기사 전문(결재: 앱에서만)을 서버에 있는 파일에서 읽어 찍는다. 웹 터미널과 같은 줄. */
  private printFullText(id: string, withTitle: boolean): void {
    const s = this.session;
    let ft: FullTextLike | null = null;
    if (/^[a-z0-9-]+$/i.test(id)) {
      const f = join(FULLTEXT_DIR, `${id}.json`);
      try {
        if (existsSync(f)) ft = JSON.parse(readFileSync(f, 'utf8')) as FullTextLike;
      } catch {
        ft = null;
      }
    }
    if (!s.input) {
      s.flushAll();
      s.grid.carriageReturn();
      s.grid.clearToEol();
    }
    s.print(fullTextLines(ft, s.lang, withTitle));
    s.prompt();
  }

  private tick(): void {
    const s = this.session;
    const now = Date.now();
    const dt = now - this.last;
    this.last = now;
    if (s.busy) {
      const d = charsDue(dt, CPS, this.carry);
      this.carry = d.carry;
      if (d.n > 0) s.pump(d.n);
    } else this.carry = 0;
    this.flushScreen();
    if (this.closing && !s.busy) this.close();
  }

  private flushScreen(): void {
    const out = this.vt.render(this.session.grid);
    if (out) this.write(out);
  }

  private bumpIdle(): void {
    const timers = this.opts.timers ?? SYSTEM_TIMERS;
    if (this.idle) timers.clearTimeout(this.idle);
    this.idle = timers.setTimeout(() => {
      this.session.notice([' Idle for 10 minutes. NO CARRIER']);
      this.session.flushAll();
      this.flushScreen();
      this.close();
    }, this.opts.idleMs ?? DEFAULT_LIMITS.idleMs);
  }

  /** BYE·Ctrl-D: 남은 출력을 다 보낸 뒤 끊는다. */
  hangup(): void {
    if (this.closing) return;
    this.closing = true;
    this.session.flushAll();
    this.flushScreen();
    this.write('\r\n');
    setTimeout(() => this.close(), 50);
  }

  close(): void {
    if (this.ended) return;
    this.ended = true;
    if (this.timer) clearInterval(this.timer);
    const timers = this.opts.timers ?? SYSTEM_TIMERS;
    if (this.idle) timers.clearTimeout(this.idle);
    if (this.total) timers.clearTimeout(this.total);
    this.timer = null;
    this.idle = null;
    this.total = null;
    if (!this.closing) this.closing = true;
    this.end();
  }
}
