'use client';

/**
 * 1998 단말기 화면. 80×25 문자 그리드(lib/terminal/grid.ts)를 canvas에 직접 그린다.
 * - 화면 상태·입력 편집·명령 실행·쪽 넘기기·번호 선택은 TerminalSession이 맡는다.
 * - 명령 조회는 바로 끝나고, 결과 글자는 2400bps(초당 240자)로 흘러나온다(전송 연출).
 *   오른쪽 위 [FAST] 또는 F2로 즉시 끄고, 출력 중 아무 키나 누르면 남은 글자가 바로 다 나온다.
 *   고른 속도는 localStorage에 기억한다. 스피너는 없다.
 */
import { fullTextLines } from '@/lib/archive/fulltext-lines';
import { loadFullText } from '@/lib/archive/fulltext';
import { wrapToWidth } from '@/lib/text/width';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { fetchPrivateArchive } from '@/lib/archive/client-private';
import { createRepo, PublicRepo } from '@/lib/archive/repo';
import { daewoo } from '@/lib/archive/load';
import { todayKst } from '@/lib/lineage/dates';
import { COLS, ROWS } from '@/lib/terminal/grid';
import { cellsToDrawOps, fitWide, type Theme } from '@/lib/terminal/render';
import { CPS, HANDSHAKE, TerminalSession, type SubmitResult } from '@/lib/terminal/session';
import { charsDue, readSpeed, SPEED_KEY, writeSpeed } from '@/lib/terminal/stream';
import FirstScreenHero from './FirstScreenHero';
import type { Effect } from '@/lib/terminal/engine';
import { clockFor, type TmState } from '@/lib/timemachine/screen';
import { playCue } from '@/lib/timemachine/sound';
import { MODEM_CONNECT_DELAY_MS, MODEM_SOUND_END_MS } from '@/lib/terminal/modem';
import { playModem } from './modem-audio';
import { SOUND_KEY } from './DialRing';
import TimemachineView from './TimemachineView';
import ReadingRoom from './ReadingRoom';
import { readingFor, type Reading } from '@/lib/terminal/reading';
import './botanical/version-switch.css';
import './terminal-gate.css';
import './terminal-object.css';
import { keyCells, type FKey } from '@/lib/terminal/frame';
import { menuHit, touchKeys, type TouchKey } from '@/lib/terminal/touch';
import { isTouchOnly } from './touch';
import { DEMO_VIDEO_LENGTH, DEMO_VIDEO_URL } from '@/lib/demo';

interface Props {
  visible: boolean;
  lang: Lang;
  crt: boolean;
  phosphor: Theme;
  filmOpen: boolean;
  onLang: (l: Lang) => void;
  onCrt: (on: boolean) => void;
  onPhosphor: (p: Theme) => void;
  onModern: () => void;
  /** The visitor saw STORY's line drop (NO CARRIER, 1999-08-26). */
  onLineDrop?: () => void;
  onCompanyContext: (companyKey: string) => void;
  onFilm: (eventId: string) => void;
  /** 질문 카드(Who owns the shipyard) 열기 */
  onCase: () => void;
  /** 다른 화면이 터미널에 시킨 명령(예: 질문 카드의 READ <사건 ID>) */
  pending: { id: number; text: string } | null;
  onPendingDone: (id: number) => void;
}

const FONT = '"D2Coding", "NanumGothicCoding", "Cascadia Mono", Menlo, Consolas, "Malgun Gothic", monospace';
/** VER 3: 1990년대 DOS 한글 8×16 비트맵을 옮긴 Neo둥근모 Code(spec 07, SIL OFL 1.1, frontend/public/fonts/neodgm/). */
const FONT_DOT = `"NeoDunggeunmo Code", ${FONT}`;
const LINE = 1.2;
/** BYE: how long `NO CARRIER` stays before the board answers again. */
const BYE_HOLD_MS = 2500;
/** VER 3에서 실제 키보드의 기능키(F2는 따로, 어디서나 속도 전환). */
const FKEY_CODES: Partial<Record<string, FKey>> = { F1: 'F1', F3: 'F3', F4: 'F4', F5: 'F5', F6: 'F6', F10: 'F10' };
const PAGER_CODES = new Set(['KeyN', 'KeyP', 'KeyQ', 'Space', 'Enter', 'NumpadEnter', 'PageUp', 'PageDown', 'Escape']);

/**
 * The reading room beside the screen (#105) stays in the code but does not open by itself: articles are read
 * as text inside the terminal (decision of 2026-11-30). Set to true to bring the side panel back.
 */
const READING_ROOM_AUTO = false;
/**
 * Terminal designs. VER 1 keeps the earlier frame; VER 2 is the 1998 gate (CRT object + reading room);
 * VER 3 is the terminal object of spec 06 (4:3 monitor, status line and key bar inside the grid). `?term=1|2|3`.
 */
const TERM_VERSIONS = [
  { id: '1', ko: '이전 화면', en: 'Earlier frame' },
  { id: '2', ko: '1998 관문', en: '1998 gate' },
  { id: '3', ko: '1998 단말기', en: '1998 terminal' },
] as const;
type TermVersion = (typeof TERM_VERSIONS)[number]['id'];
const isTermVersion = (v: string | null): v is TermVersion => TERM_VERSIONS.some((t) => t.id === v);

/** 실제 키보드의 F키 묶음(F1-F4, F5-F8, F9-F12). 묶음이 바뀌는 키 앞을 띄운다. */
const fkGroup = (k: string) => Math.floor((Number(k.slice(1)) - 1) / 4);

const CHIPS = ['GO MAIN', 'ARTICLES DAEWOO', 'STORY 1999', 'TUI 1998', 'TRACE 37', 'WHOIS 대우조선해양', 'LINEAGE 대우중공업', 'SOURCE sed-10099961', 'GO US', 'TRACE 9999', 'TO 2026'];
/** Company names in the chips follow the screen language (#103): an English reader should not meet Hangul on a button. */
const CHIP_EN: Record<string, string> = { 'WHOIS 대우조선해양': 'WHOIS Daewoo Shipbuilding', 'LINEAGE 대우중공업': 'LINEAGE Daewoo Heavy Industries' };


export default function Terminal1998(props: Props) {
  const { lang, crt, phosphor, filmOpen, visible } = props;
  const propsRef = useRef(props);
  propsRef.current = props;
  const sessionRef = useRef<TerminalSession | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  /** 화면 글자 사본(자동 검증용). 캔버스는 그림이라 글자가 없다. */
  const mirrorRef = useRef<HTMLPreElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);
  const blinkOn = useRef(true);
  const metrics = useRef({ cellW: 9, cellH: 18, baseline: 14, font: 15 });
  const glyphWidths = useRef(new Map<string, number>());
  const narrowRef = useRef(false);
  /** The input line the narrow glass last scrolled to; it follows the cursor only when this changes. */
  const followedInput = useRef('');
  const dirty = useRef(true);
  const drained = useRef<(() => void)[]>([]);
  const skipWait = useRef<() => void>(() => {});
  const bootingRef = useRef(true);
  const [booted, setBooted] = useState(false);
  const [fast, setFastState] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [live, setLive] = useState('');
  const [privateOn, setPrivateOn] = useState(false);
  const [online, setOnline] = useState(0);
  /** 1998 타임머신 TUI가 화면에 떠 있는가(CRT 질감·상태 막대). */
  const [tui, setTui] = useState(false);
  const [tuiYear, setTuiYear] = useState<number | null>(null);
  /** React/CSS 판이 읽는 타임머신 상태(글자 격자와 같은 상태 객체의 사본). */
  const [tmState, setTmState] = useState<TmState | null>(null);
  const [tuiSound, setTuiSound] = useState(false);
  /** 시점 전환 잔광 0.08초를 다시 틀기 위한 열쇠. */
  const [flashKey, setFlashKey] = useState(0);
  const reducedMotion = useRef(false);
  const soundRef = useRef(false);
  // VER 3 (spec 06) is the visitor default since 2026-11-30; `?term=1|2` brings back the earlier designs.
  const [ver, setVer] = useState<TermVersion>('3');
  /** The glass opens from a line once. The pane is hidden with display:none while 2026 shows, and a CSS animation restarts
   *  every time its element is shown again, so the class is dropped after the first run (a blue band flashed on every return to 1998). */
  const [glassOpened, setGlassOpened] = useState(false);
  /** The terminal switch is for the team too: `?term=` shows it. */
  const [showTermSwitch, setShowTermSwitch] = useState(false);
  /**
   * Phones (lib/terminal/touch.ts): a key bar under the monitor and tappable menu lines. A tap sends the
   * keystrokes a typist would, and does not open the phone keyboard; the bar's "Type" key does.
   */
  const [touch, setTouch] = useState(false);
  const touchRef = useRef(false);
  /** What the key bar offers: the numbered list and the pager, read from the session each frame. */
  const [keyState, setKeyState] = useState({ menuLength: 0, pager: false });
  const keySig = useRef('');
  /** The phone keyboard is open on the command line: the key bar steps aside. */
  const [typing, setTyping] = useState(false);
  /** Where the 80-column screen is scrolled on a phone: more columns to the left / right. */
  const [edge, setEdge] = useState({ left: false, right: false });
  const barRef = useRef<HTMLElement>(null);
  const [barH, setBarH] = useState(0);
  useLayoutEffect(() => {
    setBarH(barRef.current?.offsetHeight ?? 0);
  }, [touch, booted, typing, visible, keyState.menuLength > 0, keyState.pager]);
  useEffect(() => {
    touchRef.current = isTouchOnly();
    setTouch(touchRef.current);
  }, []);
  /** Focus the command line, except on a phone, where focusing opens the keyboard over the screen. */
  const focusInput = useCallback(() => {
    if (!touchRef.current) inputRef.current?.focus();
  }, []);
  const readEdge = useCallback(() => {
    const b = boxRef.current;
    if (!b) return;
    const left = b.scrollLeft > 2;
    const right = b.scrollLeft + b.clientWidth < b.scrollWidth - 2;
    setEdge((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);
  const verRef = useRef<TermVersion>('3');
  verRef.current = ver;
  /** Reading room (VER 2): the source the last command called up. */
  const [reading, setReading] = useState<Reading | null>(null);

  const draw = useCallback(() => {
    const s = sessionRef.current;
    const cv = canvasRef.current;
    if (!s || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const m = metrics.current;
    const g = s.grid;
    const cursor = g.viewOffset === 0 && blinkOn.current && g.col < COLS && !s.busy ? { row: g.row, col: g.col } : null;
    const rows = g.visibleRows();
    const ops = cellsToDrawOps(rows, propsRef.current.phosphor, m, cursor);
    ctx.textBaseline = 'alphabetic';
    const dot = verRef.current === '3';
    ctx.font = `${m.font}px ${dot ? FONT_DOT : FONT}`;
    // VER 3: 형광 번짐은 CRT를 켰을 때 글자에만(1998 재질). 배경 칸에는 번짐이 없다.
    const bloom = dot && propsRef.current.crt;
    const widths = glyphWidths.current;
    for (const o of ops) {
      if (o.op === 'rect') {
        ctx.shadowBlur = 0;
        ctx.fillStyle = o.color;
        ctx.fillRect(o.x, o.y, o.w, o.h);
      } else if (o.op === 'text') {
        ctx.fillStyle = o.color;
        if (bloom) {
          ctx.shadowColor = o.color;
          ctx.shadowBlur = 3;
        }
        if (!o.wide) {
          ctx.fillText(o.ch, o.x, o.y, o.maxWidth);
          continue;
        }
        let gw = widths.get(o.ch);
        if (gw === undefined) {
          gw = ctx.measureText(o.ch).width;
          widths.set(o.ch, gw);
        }
        const f = fitWide(gw, o.maxWidth, m.cellW);
        if (f.scaleX === 1) ctx.fillText(o.ch, o.x + f.dx, o.y);
        else {
          ctx.save();
          ctx.translate(o.x + f.dx, o.y);
          ctx.scale(f.scaleX, 1);
          ctx.fillText(o.ch, 0, 0);
          ctx.restore();
        }
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = o.color;
        ctx.fillRect(o.x, o.y, o.w, 1);
      }
    }
    ctx.shadowBlur = 0;
    const box = boxRef.current;
    // Narrow screens follow the cursor only when the visitor's own input line changes. While output
    // streams (2400 bps) the cursor sweeps each line from column 0 to 79, and following it swung the
    // glass left and right about five times a second (28 jumps in 6 s, measured 2026-12-01 at 375 px);
    // following on every redraw also pulled a visitor who had swiped right back to the left.
    const typed = s.input !== followedInput.current;
    followedInput.current = s.input;
    if (narrowRef.current && box && g.viewOffset === 0 && typed && !s.busy) {
      const cx = Math.min(g.col, COLS - 1) * m.cellW;
      if (cx < box.scrollLeft) box.scrollLeft = Math.max(0, cx - 4 * m.cellW);
      else if (cx + 2 * m.cellW > box.scrollLeft + box.clientWidth) box.scrollLeft = cx + 4 * m.cellW - box.clientWidth;
    }
    // 화면 글자 사본을 DOM에 남긴다(캔버스 대신 읽을 수 있게). 화면 읽기 프로그램은 위의 aria-live를 쓴다.
    if (mirrorRef.current) mirrorRef.current.textContent = g.toText();
    dirty.current = false;
  }, []);

  /** 상자 크기에 맞춰 80×25가 들어가는 글자 크기를 고른다(정수 픽셀 칸). */
  const layout = useCallback(() => {
    const cv = canvasRef.current;
    const box = boxRef.current;
    if (!cv || !box) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const bw = Math.max(200, box.clientWidth);
    const bh = Math.max(150, box.clientHeight);
    ctx.font = `100px ${verRef.current === '3' ? FONT_DOT : FONT}`;
    const ratio = ctx.measureText('M').width / 100 || 0.6;
    const narrow = window.innerWidth < 720;
    narrowRef.current = narrow;
    const fitW = Math.floor(bw / COLS);
    const fitH = Math.floor((bh * ratio) / (ROWS * LINE));
    const cellW = narrow ? Math.max(6, fitW) : Math.max(5, Math.min(fitW, fitH));
    const font = Math.round((cellW / ratio) * 10) / 10;
    const cellH = Math.ceil(font * LINE);
    metrics.current = { cellW, cellH, baseline: Math.round(font * 0.95), font };
    glyphWidths.current.clear();
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.ceil(COLS * cellW * dpr);
    cv.height = Math.ceil(ROWS * cellH * dpr);
    cv.style.width = `${COLS * cellW}px`;
    cv.style.height = `${ROWS * cellH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }, [draw]);

  /** 출력이 다 나올 때까지 기다린다(FAST면 바로). */
  const whenDrained = useCallback(
    () =>
      new Promise<void>((res) => {
        const s = sessionRef.current;
        if (!s || !s.busy) return res();
        drained.current.push(res);
      }),
    [],
  );

  const setSpeed = useCallback((nextFast: boolean) => {
    const s = sessionRef.current;
    setFastState(nextFast);
    writeSpeed(window.localStorage, nextFast ? 'fast' : '2400');
    if (s) {
      s.setFast(nextFast);
      dirty.current = true;
    }
    if (nextFast) skipWait.current();
  }, []);

  /** 출력 중 키: 남은 글자를 바로 다 쓴다(이번 출력만, 속도 설정은 그대로). */
  const skip = useCallback(() => {
    const s = sessionRef.current;
    if (!s) return;
    s.flushAll();
    skipWait.current();
    dirty.current = true;
  }, []);

  /**
   * DIAL / ATDT: 모뎀 접속음을 내고, 소리가 끝나면(또는 아무 키나 누르면) CONNECT 줄을 찍는다.
   * 소리를 끈 방문자는 소리 없이 CONNECT만 바로 본다. 브라우저는 키 입력 없이 소리를 막으므로
   * 소리는 명령을 친 그 입력 직후에만 난다.
   */
  const dialAbort = useRef<(() => void) | null>(null);
  const startDial = useCallback(() => {
    dialAbort.current?.();
    let soundOn = true;
    try {
      soundOn = window.localStorage.getItem(SOUND_KEY) !== 'off';
    } catch {
      /* 저장소가 없으면 켠 것으로 본다 */
    }
    let ctx: AudioContext | null = null;
    let stop = () => {};
    if (soundOn) {
      try {
        ctx = new AudioContext();
        void ctx.resume();
        stop = playModem(ctx);
      } catch {
        ctx = null;
      }
    }
    let ended = false;
    let timer = 0;
    const onKey = () => end(true);
    const end = (connect: boolean) => {
      if (ended) return;
      ended = true;
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey, true);
      stop();
      if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
      dialAbort.current = null;
      const ss = sessionRef.current;
      if (connect && ss) {
        ss.notice([' \x1b[1mCONNECT 2400\x1b[22m']);
        dirty.current = true;
      }
    };
    timer = window.setTimeout(() => end(true), ctx ? MODEM_SOUND_END_MS + MODEM_CONNECT_DELAY_MS + 50 : 300);
    // 소리를 내는 동안 키를 누르면 건너뛴다(이미 친 글자는 그대로 입력된다).
    if (ctx) window.addEventListener('keydown', onKey, true);
    dialAbort.current = () => end(false);
  }, []);
  useEffect(() => () => dialAbort.current?.(), []);

  const finish = useCallback(
    async (r: SubmitResult) => {
      await whenDrained();
      setLive(r.text);
      const p = propsRef.current;
      // 2026-11-30 (정하림 결정): 기사는 터미널 안에 글자로만 보인다. 옆 열람실은 저절로 열지 않는다(READING_ROOM_AUTO).
      const room = READING_ROOM_AUTO && verRef.current === '2' ? readingFor({ ran: r.ran, effects: r.effects as Effect[] }, sessionRef.current?.repo ?? PublicRepo) : null;
      if (room) setReading(room);
      for (const e of r.effects as Effect[]) {
        if (e.type === 'company-context') p.onCompanyContext(e.companyKey);
        if (e.type === 'lang') p.onLang(e.lang);
        if (e.type === 'color') p.onPhosphor(e.theme);
        if (e.type === 'crt') p.onCrt(e.on);
        if (e.type === 'microfilm' && room?.eventId !== e.eventId) p.onFilm(e.eventId);
        if (e.type === 'speed') setSpeed(sessionRef.current?.fast ?? false);
        if (e.type === 'open' && /^https:\/\//.test(e.url)) window.open(e.url, '_blank', 'noopener,noreferrer');
        if (e.type === 'fulltext') {
          const sid = e.sourceId;
          void loadFullText(sid).then((ft) => {
            const ss = sessionRef.current;
            if (!ss) return;
            // 머리말 뒤에 나온 빈 프롬프트 줄을 지우고 그 자리부터 본문(입력 중이면 그대로 둔다).
            if (!ss.input) {
              ss.grid.carriageReturn();
              ss.grid.clearToEol();
            }
            ss.print(fullTextLines(ft, propsRef.current.lang, e.withTitle));
            ss.prompt();
            dirty.current = true;
          });
        }
        if (e.type === 'dial') startDial();
        if (e.type === 'mode') p.onModern();
        if (e.type === 'line-drop') p.onLineDrop?.();
        // --- 1998 타임머신 TUI의 화면 밖 디테일 ---
        if (e.type === 'tui') setTui(e.on);
        if (e.type === 'sound-state') {
          soundRef.current = e.on;
          setTuiSound(e.on);
        }
        if (e.type === 'flash' && !reducedMotion.current) setFlashKey((n) => n + 1);
        if (e.type === 'sound' && (e.cue === 'click' || soundRef.current)) void playCue(e.cue);
        if (e.type === 'download') {
          try {
            const blob = new Blob([e.text], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = e.name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 4000);
          } catch {
            /* 내려받기가 막혀도 화면은 그대로 */
          }
        }
        if (e.type === 'bye') {
          // Hold `NO CARRIER` on screen before the board answers again, so the hang-up is seen (the story's last line).
          window.setTimeout(() => {
            const s = sessionRef.current;
            if (s) {
              s.grid.clear();
              s.boot(todayKst());
              dirty.current = true;
            }
          }, BYE_HOLD_MS);
        }
      }
      const s2 = sessionRef.current;
      const tm = s2?.tm ?? null;
      setTuiYear(tm ? tm.year : null);
      // 글자 격자 화면과 React/CSS 판이 같은 상태를 본다(흐르는 물줄기도 60ms마다 함께 간다).
      setTmState(tm ? { ...tm } : null);
      // 모션 줄이기를 켰으면 물줄기는 기다리지 않고 바로 찬 상태로 보인다.
      if (s2?.tm && reducedMotion.current && s2.tm.flowing) s2.tmKey('FLOW_END');
      dirty.current = true;
    },
    [setSpeed, whenDrained, startDial],
  );

  /** 타임머신 입력 줄에 남은 글자를 비운다(누르지 않고 모달을 닫을 때). */
  const clearTmInput = useCallback(() => {
    const s = sessionRef.current;
    if (!s) return;
    let guard = 0;
    while (s.input && guard++ < 400) s.backspace();
    dirty.current = true;
  }, []);

  const submit = useCallback(() => {
    const s = sessionRef.current;
    if (!s) return;
    const r = s.submit();
    dirty.current = true;
    void finish(r);
  }, [finish]);

  /** 타임머신 명령 한 번(키·클릭·단축키 버튼 모두 이 길로 온다). */
  const tmRun = useCallback(
    (cmd: string) => {
      const s = sessionRef.current;
      if (!s) return;
      const r = s.tmCommand(cmd);
      dirty.current = true;
      void finish(r);
    },
    [finish],
  );
  const tmRunRef = useRef(tmRun);
  tmRunRef.current = tmRun;

  /** 화면(React/CSS 판)에서 온 클릭·입력. 명령을 보낸 뒤 초점을 단말기 입력으로 돌려준다(키보드가 계속 듣게). */
  const tmUi = useCallback(
    (cmd: string) => {
      tmRun(cmd);
      inputRef.current?.focus({ preventScroll: true });
    },
    [tmRun],
  );

  /** 캔버스 클릭 → 그 칸의 클릭 영역(연도 칩·가지·단축키)을 실행한다. */
  const onGridClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const s = sessionRef.current;
      const cv = canvasRef.current;
      if (!s || !cv) return;
      const rect = cv.getBoundingClientRect();
      const m = metrics.current;
      const col = Math.floor((e.clientX - rect.left) / m.cellW);
      const row = Math.floor((e.clientY - rect.top) / m.cellH);
      if (!s.tm) {
        // Phones: a numbered menu line runs as if its number were typed (lib/terminal/touch.ts).
        if (touchRef.current && s.menu && !s.pager && row >= 0 && row < ROWS - 1) {
          const n = menuHit(s.grid.visibleRows()[row] ?? [], col, s.menu.length);
          if (n !== null) {
            e.stopPropagation(); // a picked line does not open the phone keyboard
            runChipRef.current(String(n));
            return;
          }
        }
        // VER 3: 25행 기능키 줄의 칸을 누르면 그 키(spec 06 요구 4.4).
        if (!s.frame || row !== ROWS - 1) return;
        const cell = keyCells({ fast: s.fast, elapsedMs: 0 }, s.lang).find((c) => col >= c.from && col <= c.to);
        if (cell) pressFKeyRef.current(cell.k);
        return;
      }
      const hit = s.tmHot.find((h) => h.row === row && col >= h.start && col < h.end);
      if (hit) tmRun(hit.cmd);
    },
    [tmRun],
  );

  /** 기능키(VER 3): 실제 키·25행 클릭·SSH 모두 같은 엔진 명령(lib/terminal/frame.ts). F2는 속도 전환. */
  const pressFKeyRef = useRef<(k: FKey) => void>(() => {});
  const runChip = useCallback(
    (cmd: string) => {
      const s = sessionRef.current;
      if (!s || bootingRef.current) return;
      const r = s.enter(cmd);
      dirty.current = true;
      void finish(r);
      focusInput();
    },
    [finish, focusInput],
  );
  const runChipRef = useRef(runChip);
  runChipRef.current = runChip;

  pressFKeyRef.current = (k: FKey) => {
    const s = sessionRef.current;
    if (!s || bootingRef.current || s.tm) return;
    if (k === 'F2') return setSpeed(!s.fast);
    if (s.busy) s.flushAll();
    const r = s.pressKey(k);
    dirty.current = true;
    if (r) void finish(r);
    focusInput();
  };

  /** A key on the phone key bar: the same path as the keystroke it stands for. */
  const onTouchKey = (key: TouchKey) => {
    const s = sessionRef.current;
    if (!s || bootingRef.current) return;
    const a = key.action;
    if (a.kind === 'keyboard') {
      inputRef.current?.focus(); // a tap: the phone opens its keyboard
      return;
    }
    if (a.kind === 'fkey') return pressFKeyRef.current(a.k);
    // While output is still arriving a typed key only shows the rest at once; a tapped key does the same.
    if (s.busy) return skip();
    if (a.kind === 'enter') return runChip(a.line);
    s.key(a.k);
    dirty.current = true;
  };

  // 다른 화면(질문 카드, 2026 화면)이 시킨 명령은 터미널이 보이고 접속이 끝난 뒤 실행한다.
  const { pending, onPendingDone } = props;
  useEffect(() => {
    if (!pending || !visible || !booted) return;
    runChip(pending.text);
    onPendingDone(pending.id);
  }, [pending, visible, booted, runChip, onPendingDone]);

  // 세션 + 접속 장면(ATZ → OK → ATDT 1998 → CONNECT 2400) + 주메뉴
  useEffect(() => {
    // v4(2026-11-29): 모뎀 접속 연출과 2400bps 로딩 없이 바로 주메뉴. 전화벨은 2026으로 넘어갈 때 한 번 울린다(DialRing).
    // 부팅이 끝나면 사용자가 전에 고른 속도(2400bps)를 다시 적용한다.
    const keepSlow = (() => {
      try { return window.localStorage.getItem(SPEED_KEY) !== null && readSpeed(window.localStorage) !== 'fast'; } catch { return false; }
    })();
    setFastState(true);
    const s = new TerminalSession({ lang: propsRef.current.lang, fast: true });
    sessionRef.current = s;
    let cancelled = false;
    const wait = (ms: number) =>
      new Promise<void>((res) => {
        if (s.fast) return res();
        const id = window.setTimeout(res, ms);
        skipWait.current = () => {
          window.clearTimeout(id);
          res();
        };
      });
    const priv = fetchPrivateArchive();
    layout();
    (async () => {
      const data = await Promise.race([priv, new Promise<null>((r) => window.setTimeout(() => r(null), s.fast ? 300 : 0))]);
      if (cancelled) return;
      if (data) {
        s.repo = createRepo(daewoo, data);
        setPrivateOn(true);
      }
      s.lang = propsRef.current.lang;
      s.boot(todayKst());
      dirty.current = true;
      bootingRef.current = false;
      if (keepSlow) {
        s.fast = false;
        setFastState(false);
      }
      setBooted(true);
      focusInput();
      if (!data) {
        const late = await priv;
        if (late && !cancelled) {
          s.repo = createRepo(daewoo, late);
          setPrivateOn(true);
        }
      }
    })();
    return () => {
      cancelled = true;
      skipWait.current();
      sessionRef.current = null;
    };
  }, [layout, whenDrained]);

  // 전송 루프: 프레임마다 지난 시간만큼 글자를 꺼내 쓴다.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let carry = 0;
    let wasBusy = false;
    const tick = (now: number) => {
      const s = sessionRef.current;
      const dt = now - last;
      last = now;
      if (s && s.busy) {
        const d = charsDue(dt, CPS, carry);
        carry = d.carry;
        if (d.n > 0) {
          s.pump(d.n);
          dirty.current = true;
        }
      } else carry = 0;
      const busy = !!s?.busy;
      if (busy !== wasBusy) {
        wasBusy = busy;
        setStreaming(busy);
      }
      if (!busy && drained.current.length) {
        const list = drained.current;
        drained.current = [];
        list.forEach((f) => f());
      }
      if (dirty.current) draw();
      if (s && touchRef.current) {
        const menuLength = s.tm ? 0 : (s.menu?.length ?? 0);
        const pager = !s.tm && !!s.pager;
        const sig = `${menuLength}|${pager}`;
        if (sig !== keySig.current) {
          keySig.current = sig;
          setKeyState({ menuLength, pager });
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  const shownLang = useRef(lang);
  useEffect(() => {
    if (sessionRef.current) sessionRef.current.lang = lang;
    // 위쪽 EN/한국어를 바꾸면 화면을 지우고 메뉴를 그 언어로 다시 띄운다(이전 언어의 출력이 위에 남아 반반 섞이지 않게).
    // 접속 전·TUI 중에는 하지 않는다.
    if (shownLang.current === lang) return;
    shownLang.current = lang;
    if (booted && !tmState) {
      sessionRef.current?.grid.clear();
      runChip('GO MAIN');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  useEffect(() => {
    dirty.current = true;
  }, [phosphor]);

  useEffect(() => {
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion.current = reduce;
    const blink = reduce
      ? 0
      : window.setInterval(() => {
          blinkOn.current = !blinkOn.current;
          dirty.current = true;
        }, 530);
    // 1초마다 접속 시간을, 타임머신이 떠 있으면 그 시계도 새로 그린다.
    const clock = window.setInterval(() => {
      setOnline((x) => x + 1);
      if (sessionRef.current?.tm) dirty.current = true;
    }, 1000);
    // 물줄기·도트 프린터는 60ms마다 한 칸씩 나간다.
    const tmTick = window.setInterval(() => {
      const s = sessionRef.current;
      if (!s?.tm) return;
      if (s.tm.flowing) tmRunRef.current('TUI KEY FLOW_TICK');
      else if (s.tm.modal?.kind === 'print' && s.tm.modal.printing) tmRunRef.current('TUI KEY PRINT_TICK');
    }, 60);
    return () => {
      window.removeEventListener('resize', onResize);
      if (blink) window.clearInterval(blink);
      window.clearInterval(clock);
      window.clearInterval(tmTick);
    };
  }, [layout]);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('term');
    if (isTermVersion(fromUrl)) { setVer(fromUrl); setShowTermSwitch(true); }
  }, []);
  useEffect(() => {
    const id = window.setTimeout(() => layout(), 40);
    return () => window.clearTimeout(id);
  }, [reading, ver, layout]);
  // VER 3: 세션이 상태줄·기능키 줄을 그린다(spec 06). 도트 글꼴이 내려오면 칸 크기를 다시 잰다.
  useEffect(() => {
    const s = sessionRef.current;
    if (!s || !booted) return;
    s.setFrame(ver === '3', todayKst());
    if (s.fast) s.flushAll();
    dirty.current = true;
    if (ver === '3' && document.fonts?.load) void document.fonts.load('32px "NeoDunggeunmo Code"').then(() => layout());
  }, [ver, booted, layout]);
  const pickVer = (id: TermVersion) => {
    setVer(id);
    if (id === '1') setReading(null);
    const url = new URL(window.location.href);
    url.searchParams.set('term', id);
    window.history.replaceState(null, '', url);
  };

  // F2: 어디서 눌러도 속도 전환(터미널이 보일 때)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'F2' || !propsRef.current.visible) return;
      e.preventDefault();
      setSpeed(!(sessionRef.current?.fast ?? false));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSpeed]);

  useEffect(() => {
    if (!visible) return;
    const id = window.setTimeout(() => {
      layout();
      readEdge();
      if (!filmOpen) focusInput();
    }, 50);
    return () => window.clearTimeout(id);
  }, [visible, filmOpen, layout, focusInput, readEdge]);

  // Phones: when the keyboard opens over the page, keep the screen's last line (the prompt) in view.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!touch || !vv) return;
    const onResize = () => {
      if (document.activeElement === inputRef.current) boxRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, [touch]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const s = sessionRef.current;
    if (!s || e.key === 'F2') return;
    // --- 1998 타임머신 TUI: 단축키가 먼저다. 글자는 [:] 명령줄·F3 검색에서만 받는다.
    if (s.tm) {
      if (s.tm.typing) {
        if (e.key === 'Escape') {
          e.preventDefault();
          while (s.input) s.backspace();
          tmRun('TUI KEY ESC');
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          submit();
          return;
        }
        return; // 나머지 글자는 입력 줄이 받는다
      }
      const named: Record<string, string> = {
        ArrowLeft: 'LEFT',
        ArrowRight: 'RIGHT',
        ArrowUp: 'UP',
        ArrowDown: 'DOWN',
        Enter: 'ENTER',
        Escape: 'ESC',
        F1: 'F1',
        F3: 'F3',
        PageUp: 'PGUP',
        PageDown: 'PGDN',
        ' ': 'SPACE',
      };
      const single: Record<string, string> = { p: 'P', s: 'S', n: 'N', g: 'GAP', ':': ':', '/': ':' };
      const key = named[e.key] ?? single[e.key.toLowerCase()];
      e.preventDefault();
      if (key) tmRun(`TUI KEY ${key}`);
      return;
    }
    // VER 3: 실제 키보드의 기능키. 막대에 있는 키만 브라우저 기본 동작(F5 새로고침 등)을 막는다.
    if (verRef.current === '3' && s.frame) {
      const fk = FKEY_CODES[e.key];
      if (fk) {
        e.preventDefault();
        pressFKeyRef.current(fk);
        return;
      }
    }
    // 접속 장면·출력 중: 아무 키 = 남은 글자 바로 쓰기
    if (bootingRef.current || s.busy) {
      skip();
      e.preventDefault();
      return;
    }
    if (s.pager && PAGER_CODES.has(e.code)) {
      const k = e.code === 'KeyN' ? 'n' : e.code === 'KeyP' ? 'p' : e.code === 'KeyQ' ? 'q' : e.code === 'Space' ? ' ' : e.code === 'NumpadEnter' ? 'Enter' : e.code;
      s.key(k);
      e.preventDefault();
      dirty.current = true;
      return;
    }
    if (composing.current || e.nativeEvent.isComposing) return;
    const k = e.key;
    let handled = true;
    if (k === 'Enter') submit();
    else if (k === 'Backspace') s.backspace();
    else if (k === 'ArrowUp') s.historyUp();
    else if (k === 'ArrowDown') s.historyDown();
    else if (k === 'PageUp') s.grid.scrollView(12);
    else if (k === 'PageDown') s.grid.scrollView(-12);
    else if (k === 'l' && e.ctrlKey) {
      s.grid.clear();
      s.prompt();
      s.flushAll();
    } else handled = false;
    if (handled) {
      e.preventDefault();
      blinkOn.current = true;
      dirty.current = true;
    }
  };

  const takeText = (text: string) => {
    const s = sessionRef.current;
    if (!s || bootingRef.current || !text) return;
    s.type(text);
    blinkOn.current = true;
    dirty.current = true;
  };

  const onInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    if (composing.current) return;
    const el = e.currentTarget;
    takeText(el.value);
    el.value = '';
  };

  const hh = String(Math.floor(online / 3600)).padStart(2, '0');
  const mm = String(Math.floor((online % 3600) / 60)).padStart(2, '0');
  const ss = String(online % 60).padStart(2, '0');
  const ko = lang === 'ko';
  const screen = (
    <div
      className="screen"
      onClick={(e) => {
        // A text box drawn over the screen (the time machine's WHOIS and command prompt) keeps its own focus;
        // pulling focus back to the hidden terminal input here sent the visitor's next keys to the wrong place.
        if (e.target instanceof Element && e.target.closest('.tmw-prompt, input, select')) return;
        inputRef.current?.focus();
      }}
    >
      <div
        ref={boxRef}
        className="grid-host"
        aria-hidden={tmState ? true : undefined}
        onClick={onGridClick}
        onScroll={readEdge}
        onWheel={(e) => {
          sessionRef.current?.grid.scrollView(e.deltaY < 0 ? 3 : -3);
          dirty.current = true;
        }}
      >
        <canvas ref={canvasRef} className="grid-canvas" role="img" aria-label={ko ? '80×25 문자 단말기 화면' : '80×25 character terminal screen'} />
      </div>
      {/* phones: a shaded edge where more of the 80 columns lies beyond the glass */}
      <div className="grid-edge" data-left={edge.left} data-right={edge.right} aria-hidden />

      {tmState ? (
        <TimemachineView
          state={tmState}
          lang={lang}
          repo={sessionRef.current?.repo}
          clock={clockFor(tmState, {
            lang,
            repo: sessionRef.current?.repo ?? PublicRepo,
            today: todayKst(new Date()),
            now: () => new Date(),
          })}
          today={todayKst(new Date())}
          onCommand={tmUi}
          onClearInput={clearTmInput}
        />
      ) : null}
      <textarea
        ref={inputRef}
        className="grid-input"
        aria-label={ko ? '명령 입력' : 'Command input'}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        onKeyDown={onKeyDown}
        onInput={onInput}
        onFocus={() => touchRef.current && setTyping(true)}
        onBlur={() => setTyping(false)}
        onCompositionStart={() => (composing.current = true)}
        onCompositionEnd={(e) => {
          composing.current = false;
          takeText(e.data);
          e.currentTarget.value = '';
        }}
      />
      <div className="sr-only" aria-live="polite">
        {live}
      </div>
      <pre ref={mirrorRef} className="sr-only" data-testid="screen-text" aria-hidden="true" />
      {crt && <div className="scanlines" aria-hidden />}
      {tui && <div className="tui-crt" aria-hidden />}
      {tui && flashKey > 0 && <div className="tui-afterglow" key={flashKey} aria-hidden />}
      {crt && <div className="vignette" aria-hidden />}
    </div>
  );

  const termSwitch = !showTermSwitch ? null : (
    <nav className="lv-switch term-switch" aria-label={ko ? '단말기 화면 버전' : 'Terminal version'}>
      <span>{ko ? '단말기' : 'Terminal'}</span>
      {TERM_VERSIONS.map((v) => <button key={v.id} type="button" aria-pressed={ver === v.id} className={ver === v.id ? 'on' : ''} onClick={() => pickVer(v.id)}><b>VER {v.id}</b>{ko ? v.ko : v.en}</button>)}
    </nav>
  );

  if (ver === '3') {
    return (
      <section className={`term-wrap term-object phosphor-${phosphor} ${crt ? 'crt-on' : 'crt-off'}`}>
        <div className="tobj-room">
          <div className="tobj-plaque">
            <h1>{ko ? <><span>1999년,</span> <span>끝났다고들 했다.</span> <span>그 조각들은</span> <span>지금 어디에?</span></> : <><span>In 1999</span> <span>it was said to be over.</span> <span>Where did</span> <span>its pieces go?</span></>}</h1>
            <p>{ko ? '서울경제신문(1960년 창간)에서 만들었습니다. 2026과 같은 기록을 1998의 방식으로 읽습니다.' : 'Built at Seoul Economic Daily, founded in 1960. The same record as 2026, read the way 1998 would.'}</p>
            <p className="tobj-plaque-links">
              <a className="tobj-demo" href={DEMO_VIDEO_URL} target="_blank" rel="noopener noreferrer">
                <span aria-hidden>▶</span> {ko ? `데모 영상 ${DEMO_VIDEO_LENGTH}` : `Watch the demo · ${DEMO_VIDEO_LENGTH}`}
              </a>
              <span className="tobj-keys">
                {ko ? 'F키 없이도 됩니다 — 메뉴 번호 1–8을 입력하거나 화면 맨 아랫줄의 키를 클릭하세요.' : 'No function keys needed — type a menu number 1–8, or click a key on the screen’s last line.'}
              </span>
            </p>
            {termSwitch}
          </div>
          <div className="tobj-unit">
            <div className={glassOpened ? 'tobj-monitor' : 'tobj-monitor power-on'} onAnimationEnd={(e) => { if (e.animationName === 'tobjPower') setGlassOpened(true); }}>
              <div className="tobj-inset">{screen}</div>
              <div className="tobj-chin">
                <span className="tobj-plate">ATLAS-98</span>
                <span className="tobj-spec">
                  80×25 · KS C 5601 · {fast ? 'FAST' : '2400 BPS'}
                  {streaming && !fast && <button type="button" className="tobj-skip" onClick={skip}>▸▸ SKIP</button>}
                  <i className="tobj-knob" aria-hidden />
                  <i className="tobj-knob" aria-hidden />
                </span>
                <span className="tobj-power"><i className="tobj-led" aria-hidden />POWER</span>
              </div>
            </div>
            <div className="tobj-stand" aria-hidden />
            <p className="tobj-hint">{ko ? '휴대폰을 가로로 돌리면 80칸 화면이 한눈에 보입니다. 세로에서는 화면을 옆으로 밀어 보세요.' : 'Turn your phone sideways to see the full 80-column screen. In portrait, swipe the screen sideways.'}</p>
            {/* the bar is fixed to the bottom of the phone screen; this keeps the page's last lines above it */}
            {barH > 0 && <div className="tkeys-space" style={{ height: barH }} aria-hidden />}
            {touch && booted && !typing && visible && (() => {
              const bar = touchKeys({ ...keyState, fast }, lang);
              const btn = (k: TouchKey) => (
                <button key={k.id} type="button" onClick={() => onTouchKey(k)} aria-label={k.action.kind === 'enter' ? `${ko ? '번호' : 'Number'} ${k.label}` : undefined}>
                  {k.code && <b>{k.code}</b>}
                  {k.label}
                </button>
              );
              return (
                <nav ref={barRef} className="tkeys" aria-label={ko ? '터치 키' : 'Touch keys'}>
                  {bar.pick.length > 0 && <>
                    <p className="tkeys-note">{keyState.pager ? (ko ? '긴 글: 쪽을 넘기세요' : 'Long output: turn the page') : ko ? '번호 고르기 · 화면의 메뉴 줄도 누를 수 있습니다' : 'Pick a number · menu lines on the screen work too'}</p>
                    <div className={`tkeys-row ${keyState.pager ? 'tkeys-page' : 'tkeys-pick'}`}>{bar.pick.map(btn)}</div>
                  </>}
                  <div className="tkeys-row tkeys-cmd">{bar.commands.map(btn)}</div>
                </nav>
              );
            })()}
          </div>
        </div>
        <div className="tobj-desk" aria-hidden />
      </section>
    );
  }

  if (ver === '2') {
    const keys: { k: string; label: string; run: () => void; on?: boolean }[] = [
      { k: 'F1', label: ko ? '도움말' : 'Help', run: () => runChip('HELP') },
      { k: 'F2', label: fast ? 'FAST' : '2400', run: () => setSpeed(!fast), on: fast },
      { k: 'F3', label: ko ? '기사' : 'Articles', run: () => runChip(ko ? 'ARTICLES 대우' : 'ARTICLES DAEWOO') },
      { k: 'F4', label: ko ? '대우 추적' : 'Trace', run: () => runChip(ko ? 'PATH 대우인터내셔널' : 'PATH Daewoo International') },
      { k: 'F5', label: '2026', run: () => runChip('TO 2026') },
      { k: 'F6', label: ko ? '원문대조' : 'Compare', run: () => runChip('COMPARE') },
      { k: 'F10', label: ko ? '메인' : 'Main', run: () => runChip('GO MAIN') },
    ];
    return (
      <section className={`term-wrap term-gate phosphor-${phosphor} ${crt ? 'crt-on' : 'crt-off'}`}>
        <div className="gate-top">
          <div className="gate-plaque">
            <h1>{ko ? <><span>1999년, 끝났다고들 했다.</span> <span>그 조각들은 지금 어디에?</span></> : <><span>In 1999 it was said to be over.</span> <span>Where did its pieces go?</span></>}</h1>
            <p>{ko ? '서울경제신문(1960년 창간)에서 만들었습니다. 2026과 같은 기록을 1998의 방식으로 읽습니다.' : 'Built at Seoul Economic Daily, founded in 1960. The same record as 2026, read the way 1998 would.'}</p>
            <p className="tobj-plaque-links">
              <a className="tobj-demo" href={DEMO_VIDEO_URL} target="_blank" rel="noopener noreferrer">
                <span aria-hidden>▶</span> {ko ? `데모 영상 ${DEMO_VIDEO_LENGTH}` : `Watch the demo · ${DEMO_VIDEO_LENGTH}`}
              </a>
              <span className="tobj-keys">
                {ko ? 'F키 없이도 됩니다 — 메뉴 번호 1–8을 입력하거나 화면의 키 줄을 클릭하세요.' : 'No function keys needed — type a menu number 1–8, or click a key on the screen’s last line.'}
              </span>
            </p>
          </div>
          {termSwitch}
        </div>
        <div className={`gate-row ${reading ? 'with-paper' : ''}`}>
          <div className="bezel bezel-crt">
            {screen}
            <div className="fkeys" role="toolbar" aria-label={ko ? '기능 키' : 'Function keys'}>
              {streaming && !fast && <button type="button" className="fk-skip" onClick={skip}>▸▸ SKIP</button>}
              {keys.map((key, i) => <button key={key.k} type="button" className={`${key.on ? 'on' : ''} ${i > 0 && fkGroup(keys[i - 1]!.k) !== fkGroup(key.k) ? 'fk-group' : ''}`} aria-pressed={key.on ?? undefined} disabled={!booted && key.k !== 'F2'} onClick={key.run}><b>{key.k}</b>{key.label}</button>)}
            </div>
            <div className="bezel-label">
              <span className="led" /> ATLAS-98 · 80×25 · KS C 5601 · GUEST · {ko ? '접속' : 'ONLINE'} {hh}:{mm}:{ss} · {fast ? 'FAST' : '2400 BPS'} · {privateOn ? (ko ? '비공개 아카이브 연결됨(로컬 전용)' : 'private archive connected (local only)') : (ko ? '공개 데이터만' : 'public data only')}
            </div>
          </div>
          {reading && <ReadingRoom lang={lang} reading={reading} onClose={() => setReading(null)} onFilm={props.onFilm} />}
        </div>
      </section>
    );
  }

  return (
    <section className={`term-wrap phosphor-${phosphor} ${crt ? 'crt-on' : 'crt-off'}`}>
      <FirstScreenHero lang={lang} ready={booted} onCase={props.onCase} onFilm={props.onFilm} onTrace={() => runChip(lang === 'ko' ? 'ARTICLES 대우인터내셔널' : 'ARTICLES Daewoo International')} />
      <div className="bezel">
        <div className="bezel-head">
          <span className="bezel-title" lang="en">
            1998 Korea pre-DART Dial-up Terminal
          </span>
          <div className="speed" role="group" aria-label={ko ? '전송 속도' : 'Line speed'}>
            {streaming && !fast && (
              <button type="button" className="speed-skip" onClick={skip} title={ko ? '이번 출력 바로 다 보기 (아무 키)' : 'Show the rest now (any key)'}>
                SKIP ▸▸
              </button>
            )}
            <button type="button" className={`speed-opt ${!fast ? 'on' : ''}`} aria-pressed={!fast} onClick={() => setSpeed(false)}>
              2400 BPS
            </button>
            <button type="button" className={`speed-opt ${fast ? 'on' : ''}`} aria-pressed={fast} onClick={() => setSpeed(true)}>
              FAST ▸▸
            </button>
            <kbd className="speed-key" title={ko ? 'F2로 전환' : 'Press F2 to toggle'}>
              F2
            </kbd>
          </div>
        </div>
        {screen}
        <div className="bezel-label">
          <span className="led" /> ATLAS-98 &nbsp;·&nbsp; 80×25 · KS C 5601 &nbsp;·&nbsp;{' '}
          {ko ? '서울경제 아카이브 단말기' : 'SEOUL ECONOMIC DAILY ARCHIVE TERMINAL'}
        </div>
      </div>

      <div className="term-status">
        {tui ? <span className="st-cell inv">TUI {tuiYear ?? ''}</span> : <span className="st-cell inv">GO MAIN</span>}
        {tui ? (
          <button
            type="button"
            className={`st-cell st-btn ${tuiSound ? 'inv' : ''}`}
            aria-pressed={tuiSound}
            title={ko ? '레트로 사운드 켜기/끄기 (S)' : 'Retro sound on/off (S)'}
            onClick={() => tmRun('TUI KEY S')}
          >
            {tuiSound ? 'SND ON' : 'SND OFF'}
          </button>
        ) : (
          <span className="st-cell">{fast ? 'FAST' : '2400 BPS'}</span>
        )}
        <span className="st-cell">GUEST</span>
        <span className="st-cell">
          {ko ? '접속' : 'ONLINE'} {hh}:{mm}:{ss}
        </span>
        <span className="st-cell grow">
          {privateOn ? (ko ? '비공개 아카이브 연결됨 (로컬 전용)' : 'Private archive connected (local only)') : ko ? '공개 데이터만' : 'Public data only'}
          {ko ? ' · 번호 선택 · [N]다음 [P]이전 [Q]그만' : ' · type a number · [N]ext [P]rev [Q]uit'}
        </span>
      </div>

      {termSwitch}
      <div className="chips" aria-label={ko ? '빠른 명령' : 'Quick commands'}>
        <span className="chips-label">{ko ? '눌러서 실행 ▸' : 'Click to run ▸'}</span>
        {CHIPS.map((c) => {
          const cmd = ko ? c : (CHIP_EN[c] ?? c);
          return (
            <button key={c} className="chip" disabled={!booted} onClick={() => runChip(cmd)}>
              {cmd}
            </button>
          );
        })}
      </div>
    </section>
  );
}
