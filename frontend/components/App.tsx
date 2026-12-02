'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Lang } from '@/lib/types';
import TopBar, { type Mode } from './TopBar';
import Modern2026 from './Modern2026';
import { preloadWorld3D } from './atlas-2026/World3DHost';
import Microfilm from './Microfilm';
import DialRing, { shouldRing, takeFirstRing } from './DialRing';
import ConnectPrologue from './ConnectPrologue';
import CaseStory from './CaseStory';
import FirstVisitTrace from './first-visit/FirstVisitTrace';
import Prologue from './Prologue';

// The canvas terminal measures fonts with `window`; load it only in the browser.
const Terminal1998 = dynamic(() => import('./Terminal1998'), { ssr: false });

export default function App() {
  const [mode, setMode] = useState<Mode>('terminal');
  const [shown, setShown] = useState<Mode>('terminal');
  const [switching, setSwitching] = useState(false);
  const [lang, setLang] = useState<Lang>('en');
  const [crt, setCrt] = useState(true);
  // 1990년대 한국 PC통신의 파란 화면이 기본(spec 07). AMBER·GREEN·ANSI는 상단 버튼과 COLOR 명령으로.
  const [phosphor, setPhosphor] = useState<'pc' | 'amber' | 'green' | 'ansi'>('pc');
  const [film, setFilm] = useState<{ eventId: string; sourceIndex: number } | null>(null);
  /** 터미널에서 2026으로 갈 때 한 번 울리는 전화벨. 끝나면 2026을 연다. */
  /** 다시 걸기 화면: null = 닫힘, 'ring' = 접속음 전체(탭 세션의 첫 전환), 'quiet' = 소리 없이 1.5초. */
  const [dial, setDial] = useState<null | 'ring' | 'quiet'>(null);
  const [prologue, setPrologue] = useState(false);
  /** 서막 종류: plain = 검은 화면과 한 줄(?prologue=1), connect = 모뎀 접속 시안(?prologue=connect). */
  const [prologueKind, setPrologueKind] = useState<'plain' | 'connect'>('plain');
  const [caseOpen, setCaseOpen] = useState(false);
  // While the visitor reads the terminal, fetch the 3D code in idle time (after the connect screen is gone).
  useEffect(() => {
    if (prologue) return undefined;
    const run = () => { void preloadWorld3D().catch(() => {}); };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(run, 2500);
    return () => window.clearTimeout(t);
  }, [prologue]);
  const [lastCompanyKey, setLastCompanyKey] = useState<string | null>(null);
  const [modernCompanyKey, setModernCompanyKey] = useState<string | null>(null);
  const [pending, setPending] = useState<{ id: number; text: string } | null>(null);
  /** Safe preview only: `?entry=trace`. The visitor default stays the terminal until a separate decision. */
  const [firstVisit, setFirstVisit] = useState(false);
  const [firstVisitKey, setFirstVisitKey] = useState<string | null>(null);
  const pendingSeq = useRef(0);
  const filmOpener = useRef<HTMLElement | null>(null);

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

  /** Show modern mode with the terminal's company context. */
  const showModern = useCallback(
    (companyKey: string | null) => {
      setModernCompanyKey(companyKey);
      switchMode('modern');
    },
    [switchMode],
  );

  /** TO 2026 and the top-bar toggle continue the last unambiguous terminal lookup. */
  const toModern = useCallback(() => showModern(lastCompanyKey), [lastCompanyKey, showModern]);

  /** F5 · TO 2026: 세션의 첫 이동이면 전화벨을 먼저 울린다. 상단 전환은 바로 간다. */
  /** How the visitor came to 2026: by redialing from the terminal (F5 · TO 2026 · ATDT 2026), or by the top-bar switch. */
  const [arrival, setArrival] = useState<'redial' | 'switch'>('switch');
  /** The visitor saw STORY's line drop in this visit, so 2026 can continue after it instead of retelling 1998–1999. */
  const [sawDrop, setSawDrop] = useState(false);
  const onLineDrop = useCallback(() => setSawDrop(true), []);
  const autoWatch: 'start' | 'after-drop' | null = arrival === 'redial' ? (sawDrop ? 'after-drop' : 'start') : null;
  const terminalToModern = useCallback(() => {
    setArrival('redial');
    if (shouldRing()) setDial(takeFirstRing() ? 'ring' : 'quiet');
    else toModern();
  }, [toModern]);
  const endDial = useCallback(() => {
    setDial(null);
    toModern();
  }, [toModern]);

  /** 다른 화면(질문 카드, 2026 화면)이 시킨 터미널 명령: 터미널이 아니면 먼저 터미널로 돌아온다. */
  const runInTerminal = useCallback(
    (text: string) => {
      if (mode !== 'terminal') switchMode('terminal');
      setPending({ id: ++pendingSeq.current, text });
    },
    [mode, switchMode],
  );
  const onPendingDone = useCallback((id: number) => setPending((p) => (p && p.id === id ? null : p)), []);
  const leaveFirstVisitUrl = useCallback(() => {
    const url = new URL(window.location.href);
    for (const key of ['entry', 'trace', 'traceStep', 'event']) url.searchParams.delete(key);
    window.history.replaceState(null, '', url);
  }, []);

  // 첫 화면 시안 비교용: ?concept=case(질문 하나에 답하는 카드 먼저). 기본은 터미널.
  useEffect(() => {
    const qp = new URLSearchParams(window.location.search);
    const tracePreview = qp.get('entry') === 'trace';
    if (tracePreview) {
      setFirstVisit(true);
      setFirstVisitKey(qp.get('trace'));
      setMode('modern');
      setShown('modern');
      setPrologue(false);
    }
    // A shared explorer link (?v=old&co=…&ev=…&yr=…, written by Dashboard2026) opens 2026 directly.
    const explorerLink = qp.get('v') === 'old' && qp.has('co');
    if (explorerLink) {
      setMode('modern');
      setShown('modern');
      setPrologue(false);
    }
    if (qp.get('lang') === 'ko') setLang('ko'); // 검토용: ?lang=ko
    const c = qp.get('concept');
    // 서막: 세션당 한 번, 기본 진입(?concept 없음)에서만. 움직임 줄이기면 생략. 종류는 아래 두 가지.
    let seenP = false;
    try { seenP = window.sessionStorage.getItem('atlas.prologue.seen') === '1'; } catch { /* ignore */ }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const play = !reduce && qp.get('prologue') === '1' && !seenP; // v4: 서막은 ?prologue=1 일 때만
    if (play) setPrologue(true);
    // 접속 서막(2026-11-30 승인, docs/design/prologue-connect/v1/plan.html A안): 기본 진입에서 세션당 한 번.
    // ?prologue=connect 는 언제나 보이고, ?prologue=0 은 끄고, ?prologue=1 은 예전 검은 서막이다.
    // 자동화 브라우저(Playwright 등, navigator.webdriver)는 기본으로 건너뛴다: 캡처·영상·점검 도구가 키를 기다리며 멈추지 않게.
    const forced = qp.get('prologue');
    const automated = navigator.webdriver === true;
    if (!tracePreview && !explorerLink && !reduce && (forced === 'connect' || (forced === null && !c && !seenP && !automated))) {
      setPrologueKind('connect');
      setPrologue(true);
    }
    let timer = 0;
    if (c === 'case') setCaseOpen(true);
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

  const openFilm = useCallback((eventId: string, sourceIndex = 0) => {
    filmOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setFilm({ eventId, sourceIndex });
  }, []);
  const closeFilm = useCallback(() => {
    setFilm(null);
    window.requestAnimationFrame(() => filmOpener.current?.focus());
  }, []);

  return (
    <div className={`app mode-${shown}`}>
      <TopBar
        mode={mode}
        lang={lang}
        crt={crt}
        phosphor={phosphor}
        onMode={(m) => {
          if (m === 'modern') { setArrival('switch'); toModern(); return; }
          if (firstVisit) { setFirstVisit(false); leaveFirstVisitUrl(); }
          switchMode(m);
        }}
        onLang={setLang}
        onCrt={setCrt}
        onPhosphor={setPhosphor}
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
            onModern={terminalToModern}
            onLineDrop={onLineDrop}
            onCompanyContext={setLastCompanyKey}
            onFilm={openFilm}
            onCase={() => setCaseOpen(true)}
            pending={pending}
            onPendingDone={onPendingDone}
          />
        </div>
        {shown === 'modern' && (firstVisit ? (
          <FirstVisitTrace
            lang={lang}
            initialCompanyKey={firstVisitKey}
            onFilm={openFilm}
            onWorld={(companyKey) => {
              setModernCompanyKey(companyKey);
              setFirstVisit(false);
              leaveFirstVisitUrl();
            }}
            onStory={() => {
              setFirstVisit(false);
              leaveFirstVisitUrl();
              runInTerminal('STORY 1998');
            }}
          />
        ) : (
          <Modern2026 lang={lang} onFilm={openFilm} onTerminal={runInTerminal} initialCompanyKey={modernCompanyKey} autoWatch={autoWatch} />
        ))}
      </main>
      {prologue && (prologueKind === 'connect' ? <ConnectPrologue lang={lang} onDone={endPrologue} /> : <Prologue onDone={endPrologue} />)}
      {caseOpen && <CaseStory lang={lang} onClose={() => setCaseOpen(false)} onRun={(cmd) => { setCaseOpen(false); runInTerminal(cmd); }} />}
      {dial && <DialRing lang={lang} ring={dial === 'ring'} onDone={endDial} />}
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
