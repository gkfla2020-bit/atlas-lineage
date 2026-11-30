'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Lang } from '@/lib/types';
import TopBar, { type Mode } from './TopBar';
import Modern2026 from './Modern2026';
import Microfilm from './Microfilm';
import MorphOverlay from './MorphOverlay';
import SignalStory from './SignalStory';
import SignalBotanicalTransition, { type SignalTransitionSnapshot } from './botanical/SignalBotanicalTransition';
import CaseStory from './CaseStory';
import Prologue from './Prologue';
import type { GridSnapshot } from './Terminal1998';

// The canvas terminal measures fonts with `window`; load it only in the browser.
const Terminal1998 = dynamic(() => import('./Terminal1998'), { ssr: false });

export default function App() {
  const [mode, setMode] = useState<Mode>('terminal');
  const [shown, setShown] = useState<Mode>('terminal');
  const [switching, setSwitching] = useState(false);
  const [lang, setLang] = useState<Lang>('en');
  const [crt, setCrt] = useState(true);
  const [phosphor, setPhosphor] = useState<'amber' | 'green' | 'ansi'>('amber');
  const [film, setFilm] = useState<{ eventId: string; sourceIndex: number } | null>(null);
  const [morph, setMorph] = useState<GridSnapshot | null>(null);
  const [signal, setSignal] = useState(false);
  const [signalTransition, setSignalTransition] = useState<{ snapshot: SignalTransitionSnapshot; selectedKey: string } | null>(null);
  const [prologue, setPrologue] = useState(false);
  const [caseOpen, setCaseOpen] = useState(false);
  const [lastCompanyKey, setLastCompanyKey] = useState<string | null>(null);
  const [modernCompanyKey, setModernCompanyKey] = useState<string | null>(null);
  const [pending, setPending] = useState<{ id: number; text: string } | null>(null);
  const pendingSeq = useRef(0);

  const switchMode = useCallback(
    (m: Mode) => {
      if (m === mode) return;
      setMode(m);
      setSwitching(true);
      window.setTimeout(() => setShown(m), 380);
      window.setTimeout(() => setSwitching(false), 760);
    },
    [mode],
  );

  /** Show modern mode with optional terminal company context. A snapshot enables the glyph morph. */
  const showModern = useCallback(
    (companyKey: string | null, snap?: GridSnapshot) => {
      setModernCompanyKey(companyKey);
      if (!snap || mode === 'modern') return switchMode('modern');
      setMode('modern');
      setShown('modern');
      setMorph(snap);
    },
    [mode, switchMode],
  );

  /** TO 2026 and the top-bar toggle continue the last unambiguous terminal lookup. */
  const toModern = useCallback((snap?: GridSnapshot) => showModern(lastCompanyKey, snap), [lastCompanyKey, showModern]);

  /** 신호 화면에서 시킨 터미널 명령: 터미널이 아니면 먼저 터미널로 돌아온다. */
  const runInTerminal = useCallback(
    (text: string) => {
      setSignal(false);
      if (mode !== 'terminal') switchMode('terminal');
      setPending({ id: ++pendingSeq.current, text });
    },
    [mode, switchMode],
  );
  const openModern = useCallback((snapshot: SignalTransitionSnapshot) => {
    const selectedKey = lastCompanyKey ?? 'daewoo-shipbuilding';
    setSignal(false);
    setModernCompanyKey(selectedKey);
    setMode('modern');
    setShown('modern');
    setSignalTransition({ snapshot, selectedKey });
  }, [lastCompanyKey]);
  const onPendingDone = useCallback((id: number) => setPending((p) => (p && p.id === id ? null : p)), []);

  // 첫 화면 시안 비교용: ?concept=signal(신호 지도 먼저) / ?concept=case(질문 하나에 답하는 카드 먼저). 기본은 터미널.
  useEffect(() => {
    const qp = new URLSearchParams(window.location.search);
    if (qp.get('lang') === 'ko') setLang('ko'); // 검토용: ?lang=ko
    const c = qp.get('concept');
    // 서막: 세션당 한 번, 기본 진입(?concept 없음)에서만. ?prologue=1 로 다시 보기, ?prologue=0 으로 끔. 움직임 줄이기면 생략.
    let seenP = false;
    try { seenP = window.sessionStorage.getItem('atlas.prologue.seen') === '1'; } catch { /* ignore */ }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const play = !reduce && qp.get('prologue') === '1' && !seenP; // v4: 서막은 ?prologue=1 일 때만
    if (play) setPrologue(true);
    let timer = 0;
    if (c === 'signal') setSignal(true);
    else if (c === 'case') setCaseOpen(true);
    // v4(2026-11-29): 첫 화면은 두 사례와 'Trace Daewoo'가 바로 보이는 터미널. 질문 카드는 첫 화면 버튼이나
    // ?concept=case로만 연다(첫 방문 자동 열기 없음).
    return () => window.clearTimeout(timer);
  }, []);
  const endPrologue = useCallback(() => {
    try { window.sessionStorage.setItem('atlas.prologue.seen', '1'); } catch { /* ignore */ }
    setPrologue(false);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const openFilm = useCallback((eventId: string, sourceIndex = 0) => setFilm({ eventId, sourceIndex }), []);
  const closeFilm = useCallback(() => setFilm(null), []);

  return (
    <div className={`app mode-${shown}`}>
      <TopBar
        mode={mode}
        lang={lang}
        crt={crt}
        phosphor={phosphor}
        onMode={(m) => (m === 'modern' ? toModern() : switchMode(m))}
        onLang={setLang}
        onCrt={setCrt}
        onPhosphor={setPhosphor}
        onSignal={() => setSignal(true)}
      />
      <main className={`stage ${switching ? (shown === mode ? 'stage-in' : 'stage-out') : ''}`}>
        <div className={shown === 'terminal' ? 'pane' : 'pane hidden'}>
          <Terminal1998
            visible={shown === 'terminal'}
            lang={lang}
            crt={crt}
            phosphor={phosphor}
            filmOpen={film !== null}
            onLang={setLang}
            onCrt={setCrt}
            onPhosphor={setPhosphor}
            onModern={toModern}
            onCompanyContext={setLastCompanyKey}
            onFilm={openFilm}
            onSignal={() => setSignal(true)}
            onCase={() => setCaseOpen(true)}
            pending={pending}
            onPendingDone={onPendingDone}
          />
        </div>
        {shown === 'modern' && <Modern2026 lang={lang} onFilm={openFilm} onTerminal={runInTerminal} initialCompanyKey={modernCompanyKey} />}
      </main>
      {prologue && <Prologue onDone={endPrologue} />}
      {caseOpen && <CaseStory lang={lang} onClose={() => setCaseOpen(false)} onSignal={() => { setCaseOpen(false); setSignal(true); }} onRun={(cmd) => { setCaseOpen(false); runInTerminal(cmd); }} />}
      {signal && <SignalStory lang={lang} onClose={() => setSignal(false)} onRun={runInTerminal} onModern={openModern} initialCompanyKey={lastCompanyKey ?? 'daewoo-shipbuilding'} />}
      {signalTransition && <SignalBotanicalTransition snapshot={signalTransition.snapshot} selectedKey={signalTransition.selectedKey} onDone={() => setSignalTransition(null)} />}
      {morph && <MorphOverlay snapshot={morph} onDone={() => setMorph(null)} />}
      {film && (
        <Microfilm
          eventId={film.eventId}
          sourceIndex={film.sourceIndex}
          lang={lang}
          retro={shown === 'terminal'}
          onSource={(i) => setFilm({ ...film, sourceIndex: i })}
          onClose={closeFilm}
        />
      )}
    </div>
  );
}
