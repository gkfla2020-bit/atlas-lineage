'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Lang } from '@/lib/types';
import BotanicalCanvas from './botanical/BotanicalCanvas';
import ArchiveCity from './botanical/ArchiveCity';
import TimeCity from './botanical/TimeCity';
import LineageWorld from './botanical/LineageWorld';
import World3DHost from './atlas-2026/World3DHost';
import Dashboard2026 from './Dashboard2026';
import { daewoo } from '@/lib/archive/load';
import './botanical/version-switch.css';

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onTerminal?: (cmd: string) => void;
  initialCompanyKey?: string | null;
  /** The visitor redialed from the terminal: the 3D world plays the story by itself, from the start or after the line drop. */
  autoWatch?: 'start' | 'after-drop' | null;
}

/** Design versions of the arrival screen. Each stays selectable, so a new version never replaces an old one. */
const VERSIONS = [
  { id: '1', ko: '뿌리 지도', en: 'Root map' },
  { id: '2', ko: '아카이브 도시', en: 'Archive city' },
  { id: '3', ko: '타임머신 도시', en: 'Time machine city' },
  { id: '4', ko: '리니지 월드', en: 'Lineage world' },
  { id: '5', ko: '3D 세계', en: '3D world' },
] as const;
type VersionId = (typeof VERSIONS)[number]['id'];
const LATEST: VersionId = '5';
const DAEWOO_KEYS = new Set(daewoo.affiliates.map((a) => a.id));
const isVersion = (value: string | null): value is VersionId => VERSIONS.some((version) => version.id === value);

/** 2026 has two layers: the arrival (a correction notice: who is alive) and, one step down, the explorer (graph, sources, Ask). `?v=old` opens the explorer directly; `?ver=1|2|3|4|5` picks the arrival design.
 * Visitors see the latest version (VER 5) only. The version switch is for the team and shows when the address has `?ver=` (2026-12-01). */
export default function Modern2026({ lang, onFilm, onTerminal, initialCompanyKey, autoWatch = null }: Props) {
  const ko = lang === 'ko';
  const [layer, setLayer] = useState<'arrival' | 'explore'>('arrival');
  const [tab, setTab] = useState<'evidence' | 'archivist'>('evidence');
  const [ver, setVer] = useState<VersionId>(LATEST);
  const [showSwitch, setShowSwitch] = useState(false);
  const [companyKey, setCompanyKey] = useState<string | null>(initialCompanyKey ?? null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('v') === 'old') setLayer('explore');
    const fromUrl = params.get('ver');
    if (isVersion(fromUrl)) { setVer(fromUrl); setShowSwitch(true); }
  }, []);
  useEffect(() => {
    if (!initialCompanyKey) return;
    setCompanyKey(initialCompanyKey);
    // The arrival shows the 18 Daewoo paths only. A U.S. case study from the terminal (WHOIS Apple, TO 2026)
    // opens the explorer, where the graph keeps it selected.
    if (!DAEWOO_KEYS.has(initialCompanyKey)) { setTab('evidence'); setLayer('explore'); }
  }, [initialCompanyKey]);
  const onSelect = useCallback((key: string) => setCompanyKey(key), []);
  /** `share` writes the version into the URL (the team switch); moves inside the story do not. */
  const pick = (id: VersionId, share = true) => {
    setVer(id);
    if (!share) return;
    setShowSwitch(true);
    const url = new URL(window.location.href);
    url.searchParams.set('ver', id);
    window.history.replaceState(null, '', url);
  };

  if (layer === 'arrival') {
    const shared = {
      lang,
      onFilm,
      onTerminal,
      initialCompanyKey: companyKey,
      onSelect,
      onExplore: () => { setTab('evidence'); setLayer('explore'); },
      onAsk: () => { setTab('archivist'); setLayer('explore'); },
    };
    return <>
      {showSwitch && <nav className="lv-switch" aria-label={ko ? '화면 버전' : 'Screen version'}>
        <span>{ko ? '화면 버전' : 'Version'}</span>
        {VERSIONS.map((version) => <button key={version.id} aria-pressed={ver === version.id} className={ver === version.id ? 'on' : ''} onClick={() => pick(version.id)} aria-label={`VER ${version.id} ${ko ? version.ko : version.en}`}>
          <b>VER {version.id}</b>{' '}<span className="lv-name">{ko ? version.ko : version.en}</span>
        </button>)}
      </nav>}
      {ver === '1' ? <BotanicalCanvas {...shared} /> : ver === '2' ? <ArchiveCity {...shared} /> : ver === '3' ? <TimeCity {...shared} onOpenWorld={() => pick('4', false)} /> : ver === '4' ? <LineageWorld {...shared} onOpenCity={(key) => { setCompanyKey(key); pick('3', false); }} /> : <World3DHost lang={lang} autoWatch={companyKey ? null : autoWatch} onFilm={onFilm} onTerminal={onTerminal} onExplore={shared.onExplore} onSelect={onSelect} initialCompanyKey={companyKey} onNoWebgl={() => pick('4', false)} />}
    </>;
  }
  return <Dashboard2026 lang={lang} onFilm={onFilm} initialTab={tab} initialCompanyKey={companyKey} onBack={() => setLayer('arrival')} />;
}
