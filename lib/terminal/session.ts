/**
 * 터미널 세션 = 80×25 그리드 + 입력 줄 편집 + 명령 기록. DOM이 없다.
 * 웹 화면(components/Terminal1998.tsx), 스냅샷 테스트, 이후 SSH/telnet이 같은 세션을 쓴다.
 * 명령은 동기로 실행되고 결과는 바로 그리드에 쓰인다. 기다리는 표시(스피너)는 없다.
 */
import type { Lang } from '@/lib/types';
import type { ArchiveRepo } from '@/lib/archive/repo';
import { sanitizeForGrid } from '@/lib/text/cp949';
import { displayWidth } from '@/lib/text/width';
import { COLS, Grid } from './grid';
import { writeAnsi, writeLines, stripAnsi } from './ansi';
import { banner, runCommand, type Effect } from './engine';

export const PROMPT = 'ATLAS> ';
/** 입력은 프롬프트 뒤 한 줄 안에서만 편집한다(줄을 넘기면 지우는 백스페이스가 끊긴다). */
export const INPUT_MAX_WIDTH = COLS - PROMPT.length - 1;

export interface SessionOptions {
  lang?: Lang;
  repo?: ArchiveRepo;
  now?: () => number;
}

export interface SubmitResult {
  command: string;
  effects: Effect[];
  /** 해석 + 실행 + 그리드 반영에 걸린 시간(ms) */
  ms: number;
  /** 이번 출력의 보이는 글자(화면 읽기 프로그램용) */
  text: string;
}

export class TerminalSession {
  readonly grid = new Grid();
  lang: Lang;
  repo: ArchiveRepo | undefined;
  input = '';
  history: string[] = [];
  private histIdx = -1;
  private now: () => number;

  constructor(opts: SessionOptions = {}) {
    this.lang = opts.lang ?? 'en';
    this.repo = opts.repo;
    this.now = opts.now ?? Date.now;
  }

  boot(today: string): void {
    writeLines(this.grid, banner(this.lang, COLS, today, this.repo));
    this.prompt();
  }

  prompt(): void {
    writeAnsi(this.grid, `\x1b[1m${PROMPT}\x1b[22m`);
  }

  /** 글자를 입력 줄에 더한다. 한 줄 폭을 넘는 부분은 받지 않는다. */
  type(text: string): void {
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

  /** 지금 입력 줄을 실행한다. */
  submit(): SubmitResult {
    const t0 = performance.now();
    const command = this.input;
    this.input = '';
    this.histIdx = -1;
    if (command.trim()) {
      this.history.push(command);
      if (this.history.length > 100) this.history.shift();
    }
    this.grid.newline();
    const out = runCommand(command, { lang: this.lang, cols: COLS, repo: this.repo, now: this.now });
    for (const e of out.effects) {
      if (e.type === 'clear') this.grid.clear();
      if (e.type === 'lang') this.lang = e.lang;
    }
    writeLines(this.grid, out.lines);
    this.prompt();
    const ms = performance.now() - t0;
    return { command, effects: out.effects, ms, text: out.lines.map(stripAnsi).join('\n') };
  }

  /** 입력 + 실행(테스트·빠른 명령 버튼용). */
  run(line: string): SubmitResult {
    this.replaceInput('');
    this.type(line);
    return this.submit();
  }
}
