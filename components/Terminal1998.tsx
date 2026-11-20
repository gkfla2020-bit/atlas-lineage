'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import type { Lang } from '@/lib/types';
import { banner, runCommand, A } from '@/lib/terminal/engine';
import { charWidth, displayWidth } from '@/lib/text/width';
import { todayKst } from '@/lib/lineage/dates';
import { eventNo } from '@/lib/archive/load';

interface Props {
  visible: boolean;
  lang: Lang;
  crt: boolean;
  phosphor: 'amber' | 'green';
  filmOpen: boolean;
  onLang: (l: Lang) => void;
  onCrt: (on: boolean) => void;
  onPhosphor: (p: 'amber' | 'green') => void;
  onModern: () => void;
  onFilm: (eventId: string) => void;
}

const THEMES = {
  amber: {
    background: '#0d0802',
    foreground: '#ffb43a',
    cursor: '#ffd27a',
    cursorAccent: '#0d0802',
    selectionBackground: '#7a4a0a',
    brightYellow: '#ffe3a1',
    yellow: '#ffc861',
  },
  green: {
    background: '#020d06',
    foreground: '#3dff8f',
    cursor: '#b5ffd3',
    cursorAccent: '#020d06',
    selectionBackground: '#0d5a2c',
    brightYellow: '#c8ffe0',
    yellow: '#8affbb',
  },
};

const WORKOUT_NO = eventNo.get('evt-1999-08-26-workout');
const PROMPT = `${A.b('ATLAS')}> `;

const CHIPS: { cmd: string; en: string; ko: string }[] = [
  { cmd: 'HELP', en: 'HELP', ko: 'HELP' },
  { cmd: 'LIST', en: 'LIST', ko: 'LIST' },
  { cmd: 'TRACE daewoo', en: 'TRACE daewoo', ko: 'TRACE daewoo' },
  { cmd: 'EVENT 1999', en: 'EVENT 1999', ko: 'EVENT 1999' },
  { cmd: 'TRACE 6', en: 'TRACE 6 (shipyard)', ko: 'TRACE 6 (조선)' },
  { cmd: `READ ${WORKOUT_NO}`, en: `READ ${WORKOUT_NO} (microfilm)`, ko: `READ ${WORKOUT_NO} (마이크로필름)` },
];
const ASK_CHIPS = {
  en: ['ASK What happened to Daewoo Shipbuilding?', "ASK What is Daewoo's share price today?"],
  ko: ['ASK 대우조선해양은 어떻게 됐나요?', 'ASK 대우의 오늘 주가는 얼마인가요?'],
};

/** Smaller cells on phones so the 34-column banner still fits a 360px screen. */
function termFontSize() {
  if (typeof window === 'undefined') return 16;
  return window.innerWidth < 520 ? 11 : window.innerWidth < 900 ? 14 : 16;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Terminal1998(props: Props) {
  const { lang, crt, phosphor, filmOpen, visible } = props;
  const host = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const langRef = useRef(lang);
  const propsRef = useRef(props);
  const busy = useRef(false);
  const fast = useRef(false);
  const line = useRef('');
  const history = useRef<string[]>([]);
  const histIdx = useRef(-1);
  const [online, setOnline] = useState(0);
  const [booted, setBooted] = useState(false);

  propsRef.current = props;
  langRef.current = lang;

  const writeLines = useCallback(async (lines: string[], pace = 7, target?: Terminal) => {
    const term = target ?? termRef.current;
    if (!term) return;
    for (const l of lines) {
      if (termRef.current !== term) return; // a remount disposed this terminal
      term.write(l + '\r\n');
      if (!fast.current && pace > 0) await sleep(lines.length > 40 ? Math.max(2, pace / 2) : pace);
    }
  }, []);

  const submit = useCallback(
    async (input: string) => {
      const term = termRef.current;
      if (!term) return;
      busy.current = true;
      fast.current = false;
      term.write('\r\n');
      if (input.trim()) {
        history.current.push(input);
        if (history.current.length > 100) history.current.shift();
      }
      histIdx.current = -1;
      const out = runCommand(input, { lang: langRef.current, cols: term.cols });
      let reboot = false;
      for (const e of out.effects) {
        const p = propsRef.current;
        if (e.type === 'clear') term.clear();
        if (e.type === 'lang') {
          langRef.current = e.lang;
          p.onLang(e.lang);
        }
        if (e.type === 'color') p.onPhosphor(e.theme);
        if (e.type === 'crt') p.onCrt(e.on);
        if (e.type === 'bye') reboot = true;
      }
      await writeLines(out.lines);
      const film = out.effects.find((e) => e.type === 'microfilm');
      if (film && film.type === 'microfilm') propsRef.current.onFilm(film.eventId);
      if (out.effects.some((e) => e.type === 'mode')) {
        await sleep(250);
        term.write('\r\n' + PROMPT);
        line.current = '';
        busy.current = false;
        propsRef.current.onModern();
        return;
      }
      if (reboot) {
        await sleep(900);
        term.clear();
        term.write('\x1b[2J\x1b[H');
        await boot(term);
      }
      term.write('\r\n' + PROMPT);
      line.current = '';
      busy.current = false;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [writeLines],
  );

  const boot = useCallback(
    async (term: Terminal) => {
      const dial = 'ATDT 1998';
      term.write(A.d('> '));
      for (const ch of dial) {
        if (termRef.current !== term) return;
        term.write(ch);
        if (!fast.current) await sleep(55);
      }
      term.write('\r\n');
      if (!fast.current) await sleep(260);
      term.write(A.d(langRef.current === 'ko' ? '  전화 거는 중 . . . ' : '  DIALING . . . '));
      if (!fast.current) await sleep(520);
      term.write(A.b('CONNECT 9600') + '\r\n\r\n');
      if (!fast.current) await sleep(220);
      if (termRef.current !== term) return;
      await writeLines(banner(langRef.current, term.cols, todayKst()), 14, term);
      fast.current = false;
    },
    [writeLines],
  );

  // Create the terminal once.
  useEffect(() => {
    let cleanup: (() => void) | null = null;
    // Deferred: React StrictMode mounts twice in development; only the second mount builds a terminal.
    const startId = window.setTimeout(() => {
      cleanup = mount();
    }, 0);
    return () => {
      window.clearTimeout(startId);
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function mount(): (() => void) | null {
    if (!host.current) return null;
    const term = new Terminal({
      fontFamily: '"D2Coding", "Cascadia Mono", Consolas, "Malgun Gothic", monospace',
      fontSize: termFontSize(),
      lineHeight: 1.18,
      cursorBlink: true,
      cursorStyle: 'block',
      scrollback: 2000,
      theme: THEMES[propsRef.current.phosphor],
      allowProposedApi: true,
      linkHandler: {
        activate: (_e, uri) => window.open(uri, '_blank', 'noopener,noreferrer'),
      },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host.current);
    termRef.current = term;
    fitRef.current = fit;
    try {
      fit.fit();
    } catch {}
    term.focus();

    const onData = (d: string) => {
      if (busy.current) {
        fast.current = true; // any key skips the pacing
        return;
      }
      if (d === '\r') {
        void submit(line.current);
        return;
      }
      if (d === '\x7f' || d === '\b') {
        if (!line.current) return;
        const chars = Array.from(line.current);
        const last = chars.pop()!;
        line.current = chars.join('');
        const w = charWidth(last);
        term.write('\b \b'.repeat(Math.max(1, w)));
        return;
      }
      if (d === '\x03') {
        term.write('^C\r\n' + PROMPT);
        line.current = '';
        return;
      }
      if (d === '\x0c') {
        term.clear();
        return;
      }
      if (d === '\x1b[A' || d === '\x1b[B') {
        const h = history.current;
        if (!h.length) return;
        if (d === '\x1b[A') histIdx.current = histIdx.current < 0 ? h.length - 1 : Math.max(0, histIdx.current - 1);
        else histIdx.current = histIdx.current < 0 ? -1 : histIdx.current + 1;
        const next = histIdx.current >= 0 && histIdx.current < h.length ? h[histIdx.current]! : '';
        if (histIdx.current >= h.length) histIdx.current = -1;
        const back = displayWidth(line.current);
        term.write('\b \b'.repeat(back));
        line.current = next;
        term.write(next);
        return;
      }
      if (d.startsWith('\x1b')) return; // other escape sequences: ignore
      const clean = Array.from(d.replace(/[\r\n]+/g, ' '))
        .filter((c) => c >= ' ' && c !== '\x7f')
        .join('');
      if (!clean) return;
      if (displayWidth(line.current + clean) > 240) return;
      line.current += clean;
      term.write(clean);
    };
    const sub = term.onData(onData);

    busy.current = true;
    void boot(term).then(() => {
      if (termRef.current !== term) return;
      term.write(PROMPT);
      busy.current = false;
      setBooted(true);
    });

    const onResize = () => {
      if (!propsRef.current.visible) return;
      if (term.options.fontSize !== termFontSize()) term.options.fontSize = termFontSize();
      try {
        fit.fit();
      } catch {}
    };
    window.addEventListener('resize', onResize);
    const timer = window.setInterval(() => setOnline((s) => s + 1), 1000);
    return () => {
      sub.dispose();
      window.removeEventListener('resize', onResize);
      window.clearInterval(timer);
      termRef.current = null;
      term.dispose();
    };
  }

  useEffect(() => {
    if (termRef.current) termRef.current.options.theme = THEMES[phosphor];
  }, [phosphor]);

  useEffect(() => {
    if (!filmOpen && visible) termRef.current?.focus();
  }, [filmOpen, visible]);

  useEffect(() => {
    if (!visible) return;
    const id = window.setTimeout(() => {
      try {
        fitRef.current?.fit();
      } catch {}
      termRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(id);
  }, [visible]);

  const typeCommand = useCallback(
    async (cmd: string) => {
      const term = termRef.current;
      if (!term || busy.current) return;
      busy.current = true;
      if (line.current) {
        term.write('\b \b'.repeat(displayWidth(line.current)));
        line.current = '';
      }
      for (const ch of cmd) {
        term.write(ch);
        line.current += ch;
        await sleep(cmd.length > 20 ? 14 : 32);
      }
      busy.current = false;
      await submit(line.current);
      term.focus();
    },
    [submit],
  );

  const hh = String(Math.floor(online / 3600)).padStart(2, '0');
  const mm = String(Math.floor((online % 3600) / 60)).padStart(2, '0');
  const ss = String(online % 60).padStart(2, '0');
  const ko = lang === 'ko';

  return (
    <section className={`term-wrap phosphor-${phosphor} ${crt ? 'crt-on' : 'crt-off'}`}>
      <div className="bezel">
        <div className="screen" onClick={() => termRef.current?.focus()}>
          <div ref={host} className="xterm-host" />
          {crt && <div className="scanlines" aria-hidden />}
          {crt && <div className="vignette" aria-hidden />}
        </div>
        <div className="bezel-label">
          <span className="led" /> ATLAS-98 &nbsp;·&nbsp; {ko ? '서울경제 아카이브 단말기' : 'SEOUL ECONOMIC DAILY ARCHIVE TERMINAL'}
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
          {ko ? '실제 SSH/telnet 접속 예정' : 'Real SSH/telnet access planned'}: <code>ssh -p 1998 guest@atlas-lineage</code>
        </span>
      </div>

      <div className="chips" aria-label={ko ? '빠른 명령' : 'Quick commands'}>
        <span className="chips-label">{ko ? '눌러서 입력 ▸' : 'Click to type ▸'}</span>
        {CHIPS.map((c) => (
          <button key={c.cmd} className="chip" disabled={!booted} onClick={() => void typeCommand(c.cmd)}>
            {ko ? c.ko : c.en}
          </button>
        ))}
        {ASK_CHIPS[lang === 'ko' ? 'ko' : 'en'].map((c) => (
          <button key={c} className="chip chip-ask" disabled={!booted} onClick={() => void typeCommand(c)}>
            {c}
          </button>
        ))}
      </div>
    </section>
  );
}
