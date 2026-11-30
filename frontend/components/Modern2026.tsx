'use client';
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/types';
import BotanicalCanvas from './botanical/BotanicalCanvas';
import Dashboard2026 from './Dashboard2026';

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onTerminal?: (cmd: string) => void;
  initialCompanyKey?: string | null;
}

/** 2026 has two layers: the arrival (a correction notice: who is alive) and, one step down, the explorer (graph, sources, Ask). `?v=old` opens the explorer directly. */
export default function Modern2026({ lang, onFilm, onTerminal, initialCompanyKey }: Props) {
  const [layer, setLayer] = useState<'arrival' | 'explore'>('arrival');
  const [tab, setTab] = useState<'evidence' | 'archivist'>('evidence');
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('v') === 'old') setLayer('explore');
  }, []);
  if (layer === 'arrival') {
    return <BotanicalCanvas lang={lang} onFilm={onFilm} onExplore={() => { setTab('evidence'); setLayer('explore'); }} onAsk={() => { setTab('archivist'); setLayer('explore'); }} onTerminal={onTerminal} initialCompanyKey={initialCompanyKey} />;
  }
  return <Dashboard2026 lang={lang} onFilm={onFilm} initialTab={tab} initialCompanyKey={initialCompanyKey} onBack={() => setLayer('arrival')} />;
}
