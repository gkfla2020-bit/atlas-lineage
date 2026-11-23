'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Lang } from '@/lib/types';
import TopBar, { type Mode } from './TopBar';
import Dashboard2026 from './Dashboard2026';
import Microfilm from './Microfilm';

// The canvas terminal measures fonts with `window`; load it only in the browser.
const Terminal1998 = dynamic(() => import('./Terminal1998'), { ssr: false });

export default function App() {
  const [mode, setMode] = useState<Mode>('terminal');
  const [shown, setShown] = useState<Mode>('terminal');
  const [switching, setSwitching] = useState(false);
  const [lang, setLang] = useState<Lang>('en');
  const [crt, setCrt] = useState(true);
  const [phosphor, setPhosphor] = useState<'amber' | 'green'>('amber');
  const [film, setFilm] = useState<{ eventId: string; sourceIndex: number } | null>(null);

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
        onMode={switchMode}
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
            onModern={() => switchMode('modern')}
            onFilm={openFilm}
          />
        </div>
        {shown === 'modern' && <Dashboard2026 lang={lang} onFilm={openFilm} />}
      </main>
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
