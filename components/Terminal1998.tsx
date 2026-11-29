'use client';

/**
 * 1998 단말기 화면. 80×25 문자 그리드(lib/terminal/grid.ts)를 canvas에 직접 그린다.
 * - 화면 상태·입력 편집·명령 실행·쪽 넘기기·번호 선택은 TerminalSession이 맡는다.
 * - 명령 조회는 바로 끝나고, 결과 글자는 2400bps(초당 240자)로 흘러나온다(전송 연출).
 *   오른쪽 위 [FAST] 또는 F2로 즉시 끄고, 출력 중 아무 키나 누르면 남은 글자가 바로 다 나온다.
 *   고른 속도는 localStorage에 기억한다. 스피너는 없다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { fetchPrivateArchive } from '@/lib/archive/client-private';
import { createRepo } from '@/lib/archive/repo';
import { daewoo } from '@/lib/archive/load';
import { todayKst } from '@/lib/lineage/dates';
import { COLS, ROWS } from '@/lib/terminal/grid';
import { cellsToDrawOps, fitWide, type Theme } from '@/lib/terminal/render';
import { CPS, HANDSHAKE, TerminalSession, type SubmitResult } from '@/lib/terminal/session';
import { charsDue, readSpeed, SPEED_KEY, writeSpeed } from '@/lib/terminal/stream';
import FirstScreenHero from './FirstScreenHero';
import { patchPulses, type StoryPulse } from '@/lib/terminal/pulse';
import type { Effect } from '@/lib/terminal/engine';

interface Props {
  visible: boolean;
  lang: Lang;
  crt: boolean;
  phosphor: Theme;
  filmOpen: boolean;
  onLang: (l: Lang) => void;
  onCrt: (on: boolean) => void;
  onPhosphor: (p: Theme) => void;
  onModern: (snapshot?: GridSnapshot) => void;
  onFilm: (eventId: string) => void;
  /** 신호 화면 열기(앱 수준) */
  onSignal: () => void;
  /** 질문 카드(Who owns the shipyard) 열기 */
  onCase: () => void;
  /** 다른 화면이 터미널에 시킨 명령(예: 신호 화면에서 갈래를 누름) */
  pending: { id: number; text: string } | null;
  onPendingDone: (id: number) => void;
}

/** TO 2026 모핑용: 지금 화면에 보이는 글자 칸의 화면 좌표. */
export interface GridSnapshot {
  rect: { left: number; top: number; width: number; height: number };
  cellW: number;
  cellH: number;
  glyphs: { x: number; y: number; ch: string }[];
  theme: Theme;
}

const FONT = '"D2Coding", "NanumGothicCoding", "Cascadia Mono", Menlo, Consolas, "Malgun Gothic", monospace';
const LINE = 1.2;
const PAGER_CODES = new Set(['KeyN', 'KeyP', 'KeyQ', 'Space', 'Enter', 'NumpadEnter', 'PageUp', 'PageDown', 'Escape']);

const CHIPS = ['GO MAIN', 'STORY 1999', 'TRACE 37', 'WHOIS 대우조선해양', 'LINEAGE 대우중공업', 'SOURCE sed-10099961', 'GO US', 'TRACE 9999', 'TO 2026'];


export default function Terminal1998(props: Props) {
  const { lang, crt, phosphor, filmOpen, visible } = props;
  const propsRef = useRef(props);
  propsRef.current = props;
  const sessionRef = useRef<TerminalSession | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);
  const blinkOn = useRef(true);
  const metrics = useRef({ cellW: 9, cellH: 18, baseline: 14, font: 15 });
  const glyphWidths = useRef(new Map<string, number>());
  const narrowRef = useRef(false);
  const dirty = useRef(true);
  const drained = useRef<(() => void)[]>([]);
  const skipWait = useRef<() => void>(() => {});
  const bootingRef = useRef(true);
  const [booted, setBooted] = useState(false);
  const [fast, setFastState] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const pulses = useRef<StoryPulse[]>([]);
  const reducedMotion = useRef(false);
  const [live, setLive] = useState('');
  const [privateOn, setPrivateOn] = useState(false);
  const [online, setOnline] = useState(0);

  const draw = useCallback(() => {
    const s = sessionRef.current;
    const cv = canvasRef.current;
    if (!s || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const m = metrics.current;
    const g = s.grid;
    const cursor = g.viewOffset === 0 && blinkOn.current && g.col < COLS && !s.busy ? { row: g.row, col: g.col } : null;
    let rows = g.visibleRows();
    if (pulses.current.length && g.viewOffset === 0 && !reducedMotion.current) {
      const patched = patchPulses(rows, pulses.current, Date.now());
      if (patched.ok) rows = patched.rows;
      else pulses.current = []; // 화면이 바뀌었다: 연출 중지
    }
    const ops = cellsToDrawOps(rows, propsRef.current.phosphor, m, cursor);
    ctx.textBaseline = 'alphabetic';
    ctx.font = `${m.font}px ${FONT}`;
    const widths = glyphWidths.current;
    for (const o of ops) {
      if (o.op === 'rect') {
        ctx.fillStyle = o.color;
        ctx.fillRect(o.x, o.y, o.w, o.h);
      } else if (o.op === 'text') {
        ctx.fillStyle = o.color;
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
        ctx.fillStyle = o.color;
        ctx.fillRect(o.x, o.y, o.w, 1);
      }
    }
    const box = boxRef.current;
    if (narrowRef.current && box && g.viewOffset === 0) {
      const cx = Math.min(g.col, COLS - 1) * m.cellW;
      if (cx < box.scrollLeft) box.scrollLeft = Math.max(0, cx - 4 * m.cellW);
      else if (cx + 2 * m.cellW > box.scrollLeft + box.clientWidth) box.scrollLeft = cx + 4 * m.cellW - box.clientWidth;
    }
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
    ctx.font = `100px ${FONT}`;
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

  const snapshot = useCallback((): GridSnapshot | undefined => {
    const s = sessionRef.current;
    const cv = canvasRef.current;
    if (!s || !cv) return undefined;
    const r = cv.getBoundingClientRect();
    const m = metrics.current;
    const glyphs: GridSnapshot['glyphs'] = [];
    s.grid.visibleRows().forEach((row, y) =>
      row.forEach((c, x) => {
        if (!c.wideTail && c.ch.trim()) glyphs.push({ x, y, ch: c.ch });
      }),
    );
    return { rect: { left: r.left, top: r.top, width: r.width, height: r.height }, cellW: m.cellW, cellH: m.cellH, glyphs, theme: propsRef.current.phosphor };
  }, []);

  const finish = useCallback(
    async (r: SubmitResult) => {
      await whenDrained();
      setLive(r.text);
      const p = propsRef.current;
      for (const e of r.effects as Effect[]) {
        if (e.type === 'lang') p.onLang(e.lang);
        if (e.type === 'color') p.onPhosphor(e.theme);
        if (e.type === 'story') pulses.current = e.pulses;
        if (e.type === 'signal') p.onSignal();
        if (e.type === 'crt') p.onCrt(e.on);
        if (e.type === 'microfilm') p.onFilm(e.eventId);
        if (e.type === 'speed') setSpeed(sessionRef.current?.fast ?? false);
        if (e.type === 'mode') p.onModern(snapshot());
        if (e.type === 'bye') {
          const s = sessionRef.current;
          if (s) {
            s.grid.clear();
            s.boot(todayKst());
            dirty.current = true;
          }
        }
      }
    },
    [setSpeed, snapshot, whenDrained],
  );

  const submit = useCallback(() => {
    const s = sessionRef.current;
    if (!s) return;
    const r = s.submit();
    dirty.current = true;
    void finish(r);
  }, [finish]);

  const runChip = useCallback(
    (cmd: string) => {
      const s = sessionRef.current;
      if (!s || bootingRef.current) return;
      const r = s.enter(cmd);
      dirty.current = true;
      void finish(r);
      inputRef.current?.focus();
    },
    [finish],
  );

  // 다른 화면(신호 화면)이 시킨 명령은 터미널이 보이고 접속이 끝난 뒤 실행한다.
  const { pending, onPendingDone } = props;
  useEffect(() => {
    if (!pending || !visible || !booted) return;
    runChip(pending.text);
    onPendingDone(pending.id);
  }, [pending, visible, booted, runChip, onPendingDone]);

  // 이야기 화면의 흐르는 신호: 약 3회/초로 다시 그린다. 동작 줄이기 설정이면 정지 화면.
  useEffect(() => {
    reducedMotion.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = window.setInterval(() => {
      if (pulses.current.length) dirty.current = true;
    }, 320);
    return () => window.clearInterval(id);
  }, []);

  // 세션 + 접속 장면(ATZ → OK → ATDT 1998 → CONNECT 2400) + 주메뉴
  useEffect(() => {
    // 첫 방문(저장된 속도 없음)은 모뎀 접속 연출을 건너뛴다. 이후에는 사용자가 고른 속도를 따른다.
    const firstVisit = (() => {
      try { return window.localStorage.getItem(SPEED_KEY) === null; } catch { return true; }
    })();
    const startFast = firstVisit || readSpeed(window.localStorage) === 'fast';
    setFastState(startFast);
    const s = new TerminalSession({ lang: propsRef.current.lang, fast: startFast });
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
      for (const h of HANDSHAKE) {
        s.print([h.text.startsWith('CONNECT') ? `\x1b[1m${h.text}\x1b[22m` : h.text]);
        dirty.current = true;
        await whenDrained();
        if (cancelled) return;
        await wait(h.wait);
        if (cancelled) return;
      }
      s.print(['']);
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
      setBooted(true);
      inputRef.current?.focus();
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
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  useEffect(() => {
    if (sessionRef.current) sessionRef.current.lang = lang;
  }, [lang]);

  useEffect(() => {
    dirty.current = true;
  }, [phosphor]);

  useEffect(() => {
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const blink = reduce
      ? 0
      : window.setInterval(() => {
          blinkOn.current = !blinkOn.current;
          dirty.current = true;
        }, 530);
    const clock = window.setInterval(() => setOnline((x) => x + 1), 1000);
    return () => {
      window.removeEventListener('resize', onResize);
      if (blink) window.clearInterval(blink);
      window.clearInterval(clock);
    };
  }, [layout]);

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
      if (!filmOpen) inputRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(id);
  }, [visible, filmOpen, layout]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const s = sessionRef.current;
    if (!s || e.key === 'F2') return;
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

  return (
    <section className={`term-wrap phosphor-${phosphor} ${crt ? 'crt-on' : 'crt-off'}`}>
      <FirstScreenHero lang={lang} ready={booted} onDial={props.onSignal} onCase={props.onCase} onTrace={() => runChip(lang === 'ko' ? 'LINEAGE 대우인터내셔널' : 'LINEAGE Daewoo International')} />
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
        <div className="screen" onClick={() => inputRef.current?.focus()}>
          <div
            ref={boxRef}
            className="grid-host"
            onWheel={(e) => {
              sessionRef.current?.grid.scrollView(e.deltaY < 0 ? 3 : -3);
              dirty.current = true;
            }}
          >
            <canvas ref={canvasRef} className="grid-canvas" role="img" aria-label={ko ? '80×25 문자 단말기 화면' : '80×25 character terminal screen'} />
          </div>
          <textarea
            ref={inputRef}
            className="grid-input"
            aria-label={ko ? '명령 입력' : 'Command input'}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onKeyDown={onKeyDown}
            onInput={onInput}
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
          {crt && <div className="scanlines" aria-hidden />}
          {crt && <div className="vignette" aria-hidden />}
        </div>
        <div className="bezel-label">
          <span className="led" /> ATLAS-98 &nbsp;·&nbsp; 80×25 · KS C 5601 &nbsp;·&nbsp;{' '}
          {ko ? '서울경제 아카이브 단말기' : 'SEOUL ECONOMIC DAILY ARCHIVE TERMINAL'}
        </div>
      </div>

      <div className="term-status">
        <span className="st-cell inv">GO MAIN</span>
        <span className="st-cell">{fast ? 'FAST' : '2400 BPS'}</span>
        <span className="st-cell">GUEST</span>
        <span className="st-cell">
          {ko ? '접속' : 'ONLINE'} {hh}:{mm}:{ss}
        </span>
        <span className="st-cell grow">
          {privateOn ? (ko ? '비공개 아카이브 연결됨 (로컬 전용)' : 'Private archive connected (local only)') : ko ? '공개 데이터만' : 'Public data only'}
          {ko ? ' · 번호 선택 · [N]다음 [P]이전 [Q]그만' : ' · type a number · [N]ext [P]rev [Q]uit'}
        </span>
      </div>

      <div className="chips" aria-label={ko ? '빠른 명령' : 'Quick commands'}>
        <span className="chips-label">{ko ? '눌러서 실행 ▸' : 'Click to run ▸'}</span>
        {CHIPS.map((c) => (
          <button key={c} className="chip" disabled={!booted} onClick={() => runChip(c)}>
            {c}
          </button>
        ))}
      </div>
    </section>
  );
}
