'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import {
  featuredTraces,
  firstVisitTrace,
  searchFirstVisit,
  type FirstVisitEvent,
  type FirstVisitTrace as Trace,
} from '@/lib/world3d/first-visit';
import FirstVisitTracePath from './FirstVisitTracePath';
import FirstVisitEvidence from './FirstVisitEvidence';
import './first-visit.css';

type Step = 'entry' | 'path' | 'evidence';

interface Props {
  lang: Lang;
  initialCompanyKey?: string | null;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onWorld: (companyKey: string) => void;
  onStory: () => void;
}

const COPY = {
  en: {
    kicker: '1 / 3 · Find a company',
    title: <>Start with a company<br />you know today.</>,
    dek: 'Find a current name, then follow its former name, recorded events and source articles.',
    search: 'Search company or former name',
    submit: 'Trace its path',
    examples: 'Examples',
    noResults: 'No matching Daewoo path is recorded in this archive.',
    current: 'current name', former: 'former name', group: 'current group',
    storyTitle: 'Want the whole arc first?',
    storyDek: 'Connect in the style of a 1998 Korean dial-up BBS, then follow all eighteen recorded paths.',
    story: 'Watch the story',
    trust: 'Every event leads to an article or official record. Unknown successors remain record gaps.',
    preview: 'Preview · the current visitor default is unchanged',
  },
  ko: {
    kicker: '1 / 3 · 회사 찾기',
    title: <>지금 아는 회사에서<br />시작하세요.</>,
    dek: '현재 이름을 찾으면 이전 이름, 그 사이의 사건, 이를 확인할 기사를 차례로 보여 드립니다.',
    search: '회사명·옛 이름 검색',
    submit: '경로 찾기',
    examples: '예시',
    noResults: '이 아카이브에 일치하는 대우 경로가 없습니다.',
    current: '현재 이름', former: '옛 이름', group: '현재 그룹',
    storyTitle: '전체 흐름을 먼저 보고 싶나요?',
    storyDek: '1998년 한국 PC통신 방식으로 접속해 기록된 열여덟 경로를 따라갑니다.',
    story: '이야기 보기',
    trust: '모든 사건은 기사 또는 공식 기록에 연결됩니다. 확인되지 않은 후계는 기록 공백으로 남깁니다.',
    preview: '미리보기 · 현재 방문자 기본 화면은 바뀌지 않았습니다',
  },
} as const;

const validStep = (value: string | null): value is Step => value === 'entry' || value === 'path' || value === 'evidence';

export default function FirstVisitTrace({ lang, initialCompanyKey = null, onFilm, onWorld, onStory }: Props) {
  const c = lang === 'ko' ? COPY.ko : COPY.en;
  const featured = useMemo(() => featuredTraces(lang), [lang]);
  const [query, setQuery] = useState('');
  const [companyKey, setCompanyKey] = useState<string | null>(initialCompanyKey);
  const [step, setStep] = useState<Step>(initialCompanyKey ? 'path' : 'entry');
  const [eventId, setEventId] = useState<string | null>(null);
  const [urlReady, setUrlReady] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const trace = useMemo(() => companyKey ? firstVisitTrace(companyKey, lang) : null, [companyKey, lang]);
  const results = useMemo(() => searchFirstVisit(query, lang), [query, lang]);
  const event = useMemo(() => {
    if (!trace) return null;
    return trace.events.find((candidate) => candidate.eventId === eventId) ?? trace.keyEvents.at(-1) ?? null;
  }, [trace, eventId]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('trace');
    const fromStep = params.get('traceStep');
    const fromEvent = params.get('event');
    if (fromUrl && firstVisitTrace(fromUrl, lang)) setCompanyKey(fromUrl);
    if (validStep(fromStep)) setStep(fromStep);
    if (fromEvent) setEventId(fromEvent);
    setUrlReady(true);
  }, [lang]);

  useEffect(() => {
    if (!urlReady) return;
    const url = new URL(window.location.href);
    url.searchParams.set('entry', 'trace');
    if (companyKey) url.searchParams.set('trace', companyKey); else url.searchParams.delete('trace');
    url.searchParams.set('traceStep', step);
    if (step === 'evidence' && event?.eventId) url.searchParams.set('event', event.eventId); else url.searchParams.delete('event');
    window.history.replaceState(null, '', url);
  }, [urlReady, companyKey, step, event?.eventId]);

  const choose = (id: string) => {
    const next = firstVisitTrace(id, lang);
    if (!next) return;
    setCompanyKey(id);
    setQuery('');
    setEventId(next.keyEvents.at(-1)?.eventId ?? null);
    setStep('path');
  };
  const openEvent = (next: FirstVisitEvent) => { setEventId(next.eventId); setStep('evidence'); };
  const reset = () => { setCompanyKey(null); setEventId(null); setStep('entry'); window.setTimeout(() => inputRef.current?.focus(), 0); };

  if (step === 'path' && trace) {
    return <FirstVisitTracePath lang={lang} trace={trace} onEvent={openEvent} onWorld={() => onWorld(trace.id)} onReset={reset} />;
  }
  if (step === 'evidence' && trace && event) {
    return <FirstVisitEvidence lang={lang} trace={trace} event={event} onFilm={onFilm} onBack={() => setStep('path')} onWorld={() => onWorld(trace.id)} />;
  }
  return (
    <section className="fv-screen fv-entry" aria-labelledby="fv-entry-title">
      <p className="fv-preview">{c.preview}</p>
      <p className="fv-kicker">{c.kicker}</p>
      <h1 id="fv-entry-title">{c.title}</h1>
      <p className="fv-dek">{c.dek}</p>
      <form className="fv-search" role="search" onSubmit={(e) => { e.preventDefault(); if (results[0]) choose(results[0].id); }}>
        <label>
          <span className="fv-sr">{c.search}</span>
          <input ref={inputRef} type="search" value={query} placeholder={c.search} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { setQuery(''); e.currentTarget.blur(); } }} autoComplete="off" />
        </label>
        <button type="submit" className="fv-primary" disabled={!results[0]}>{c.submit}</button>
        {query && (
          <ul className="fv-results" aria-label={c.search}>
            {results.map((result) => (
              <li key={result.id}><button type="button" onClick={() => choose(result.id)}><b>{result.title}</b><span>{result.formerName}</span><small>{c[result.match]}{result.groupName ? ` · ${result.groupName}` : ''}</small></button></li>
            ))}
            {!results.length && <li className="fv-empty">{c.noResults}</li>}
          </ul>
        )}
      </form>
      <div className="fv-featured" aria-label={c.examples}>
        <span>{c.examples}</span>
        {featured.map((item) => <button key={item.id} type="button" onClick={() => choose(item.id)}>{item.currentName}</button>)}
      </div>
      <div className="fv-story-door">
        <div><b>{c.storyTitle}</b><span>{c.storyDek}</span></div>
        <button type="button" className="fv-secondary" onClick={onStory}>{c.story}</button>
      </div>
      <p className="fv-trust">{c.trust}</p>
    </section>
  );
}
