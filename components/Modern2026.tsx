'use client';
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/types';
import ArrivalLedger from './ArrivalLedger';
import Dashboard2026 from './Dashboard2026';

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onTerminal?: (cmd: string) => void;
  /** 터미널에서 마지막으로 조회한 회사(spec 04): 있으면 탐색 화면을 그 회사 선택 상태로 바로 연다 */
  focus?: string | null;
}

/** 2026 has two layers: the arrival (a correction notice: who is alive) and, one step down, the explorer (graph, sources, Ask). `?v=old` opens the explorer directly. */
export default function Modern2026({ lang, onFilm, onTerminal, focus }: Props) {
  const [layer, setLayer] = useState<'arrival' | 'explore'>(focus ? 'explore' : 'arrival');
  const [tab, setTab] = useState<'evidence' | 'archivist'>('evidence');
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('v') === 'old') setLayer('explore');
  }, []);
  if (layer === 'arrival') {
    return <ArrivalLedger lang={lang} onFilm={onFilm} onExplore={() => { setTab('evidence'); setLayer('explore'); }} onAsk={() => { setTab('archivist'); setLayer('explore'); }} onTerminal={onTerminal} />;
  }
  return <Dashboard2026 lang={lang} onFilm={onFilm} initialTab={tab} onBack={() => setLayer('arrival')} focus={focus} />;
}
