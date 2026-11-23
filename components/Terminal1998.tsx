'use client';

/**
 * 1998 단말기 화면. 80×25 문자 그리드(lib/terminal/grid.ts)를 canvas에 직접 그린다.
 * 화면 상태·입력 편집·명령 실행은 모두 TerminalSession이 맡고, 이 컴포넌트는 키 입력을 넘기고
 * 셀을 그리기만 한다. 명령은 동기로 실행되며 스피너나 기다림 표시는 없다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import type { PrivateArchive } from '@/lib/archive/archive-types';
import { createRepo } from '@/lib/archive/repo';
import { daewoo } from '@/lib/archive/load';
import { todayKst } from '@/lib/lineage/dates';
import { COLS, ROWS } from '@/lib/terminal/grid';
import { writeAnsi } from '@/lib/terminal/ansi';
import { cellsToDrawOps, fitWide, type Theme } from '@/lib/terminal/render';
import { TerminalSession } from '@/lib/terminal/session';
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
  onModern: () => void;
  onFilm: (eventId: string) => void;
}

const FONT = '"D2Coding", "NanumGothicCoding", "Cascadia Mono", Menlo, Consolas, "Malgun Gothic", monospace';
const LINE = 1.2;

const CHIPS = [
  'HELP',
  'TRACE 37',
  'TRACE 41',
  'WHOIS 대우조선해양',
  'LINEAGE 대우중공업',
  'SOURCE sed-10099961',
  'TRACE 9999',
  'TO 2026',
];

async function fetchPrivate(): Promise<PrivateArchive | null> {
  try {
    const r = await fetch('/api/private-archive', { cache: 'no-store' });
    return r.ok ? ((await r.json()) as PrivateArchive) : null;
  } catch {
    return null;
  }
}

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
  const [booted, setBooted] = useState(false);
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
    const cursor = g.viewOffset === 0 && blinkOn.current && g.col < COLS ? { row: g.row, col: g.col } : null;
    const ops = cellsToDrawOps(g.visibleRows(), propsRef.current.phosphor, m, cursor);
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
    // 좁은 화면(가로 스크롤)에서는 커서가 보이도록 가로 위치를 맞춘다.
    const box = boxRef.current;
    if (narrowRef.current && box && g.viewOffset === 0) {
      const cx = Math.min(g.col, COLS - 1) * m.cellW;
      if (cx < box.scrollLeft) box.scrollLeft = Math.max(0, cx - 4 * m.cellW);
      else if (cx + 2 * m.cellW > box.scrollLeft + box.clientWidth) box.scrollLeft = cx + 4 * m.cellW - box.clientWidth;
    }
  }, []);

  /** 상자 크기에 맞춰 80×25가 들어가는 글자 크기를 고른다. */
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
    // 칸 크기를 정수 픽셀로 맞춘다. 소수점 칸은 반전 줄에 세로 이음매를 만든다.
    // 좁은 화면에서도 칸 폭은 6px(글자 약 10px) 밑으로 줄이지 않고 가로 스크롤로 보여 준다.
    const narrow = window.innerWidth < 720;
    narrowRef.current = narrow;
    const fitW = Math.floor(bw / COLS);
    // 높이에 맞는 칸 폭: 칸 높이 = (칸 폭 / ratio) × LINE ≤ bh / ROWS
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

  const applyEffects = useCallback(
    (effects: Effect[]) => {
      const p = propsRef.current;
      for (const e of effects) {
        if (e.type === 'lang') p.onLang(e.lang);
        if (e.type === 'color') p.onPhosphor(e.theme);
        if (e.type === 'crt') p.onCrt(e.on);
        if (e.type === 'microfilm') p.onFilm(e.eventId);
        if (e.type === 'mode') p.onModern();
        if (e.type === 'bye') {
          const s = sessionRef.current;
          if (s) {
            s.grid.clear();
            s.boot(todayKst());
          }
        }
      }
    },
    [],
  );

  const submit = useCallback(() => {
    const s = sessionRef.current;
    if (!s) return;
    const r = s.submit();
    setLive(r.text);
    draw();
    applyEffects(r.effects);
  }, [applyEffects, draw]);

  const runChip = useCallback(
    (cmd: string) => {
      const s = sessionRef.current;
      if (!s) return;
      const r = s.run(cmd);
      setLive(r.text);
      draw();
      applyEffects(r.effects);
      inputRef.current?.focus();
    },
    [applyEffects, draw],
  );

  // 세션 만들기 + 접속 장면(1초 이내, 아무 키나 누르면 건너뜀)
  useEffect(() => {
    const s = new TerminalSession({ lang: propsRef.current.lang });
    sessionRef.current = s;
    let cancelled = false;
    let skip: () => void = () => {};
    const wait = (ms: number) =>
      new Promise<void>((res) => {
        const id = window.setTimeout(res, ms);
        skip = () => {
          window.clearTimeout(id);
          res();
        };
      });
    const priv = fetchPrivate();
    layout();
    (async () => {
      writeAnsi(s.grid, '> ATDT 1998');
      s.grid.newline();
      draw();
      const data = await Promise.race([priv, wait(400).then(() => null)]);
      if (cancelled) return;
      if (data) {
        s.repo = createRepo(daewoo, data);
        setPrivateOn(true);
      }
      writeAnsi(s.grid, '\x1b[1mCONNECT 9600\x1b[22m');
      s.grid.newline();
      s.grid.newline();
      draw();
      await wait(250);
      if (cancelled) return;
      if (!s.repo) {
        const late = await Promise.race([priv, Promise.resolve(null)]);
        if (late) {
          s.repo = createRepo(daewoo, late);
          setPrivateOn(true);
        }
      }
      s.lang = propsRef.current.lang;
      s.boot(todayKst());
      draw();
      setBooted(true);
      inputRef.current?.focus();
    })();
    (window as unknown as { __skipBoot?: () => void }).__skipBoot = () => skip();
    return () => {
      cancelled = true;
      sessionRef.current = null;
    };
  }, [draw, layout]);

  useEffect(() => {
    if (sessionRef.current) sessionRef.current.lang = lang;
  }, [lang]);

  useEffect(() => {
    draw();
  }, [phosphor, draw]);

  useEffect(() => {
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const blink = reduce
      ? 0
      : window.setInterval(() => {
          blinkOn.current = !blinkOn.current;
          draw();
        }, 530);
    const clock = window.setInterval(() => setOnline((x) => x + 1), 1000);
    return () => {
      window.removeEventListener('resize', onResize);
      if (blink) window.clearInterval(blink);
      window.clearInterval(clock);
    };
  }, [draw, layout]);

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
    if (!s) return;
    if (!booted) {
      (window as unknown as { __skipBoot?: () => void }).__skipBoot?.();
      e.preventDefault();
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
    }
    else handled = false;
    if (handled) {
      e.preventDefault();
      blinkOn.current = true;
      draw();
    }
  };

  const takeText = (text: string) => {
    const s = sessionRef.current;
    if (!s || !booted || !text) return;
    s.type(text);
    blinkOn.current = true;
    draw();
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
      <div className="bezel">
        <div className="screen" onClick={() => inputRef.current?.focus()}>
          <div
            ref={boxRef}
            className="grid-host"
            onWheel={(e) => {
              sessionRef.current?.grid.scrollView(e.deltaY < 0 ? 3 : -3);
              draw();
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
        <span className="st-cell inv">F1 HELP</span>
        <span className="st-cell">9600 BPS</span>
        <span className="st-cell">GUEST</span>
        <span className="st-cell">
          {ko ? '접속' : 'ONLINE'} {hh}:{mm}:{ss}
        </span>
        <span className="st-cell grow">
          {privateOn
            ? ko
              ? '비공개 아카이브 연결됨 (로컬 전용)'
              : 'Private archive connected (local only)'
            : ko
              ? '공개 데이터만'
              : 'Public data only'}
          {' · PgUp/PgDn '}
          {ko ? '스크롤백' : 'scrollback'}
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
