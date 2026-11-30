'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { daewoo, events, eventNo, L } from '@/lib/archive/load';
import { YEAR_MIN, YEAR_MAX } from '@/lib/mock/lineage-state';
import { yearOf } from '@/lib/lineage/dates';
import LineageGraph from './LineageGraph';
import LineageList from './LineageList';
import CompanyPanel from './CompanyPanel';
import ArchivistPanel from './ArchivistPanel';

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
}

type Tab = 'company' | 'archivist' | 'gaps';

export default function ModernAtlas({ lang, onFilm }: Props) {
  const ko = lang === 'ko';
  const [year, setYear] = useState(1998);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string>('daewoo-shipbuilding');
  const [tab, setTab] = useState<Tab>('company');
  const timer = useRef<number | null>(null);
  // Below 720px the node graph is unreadable; show the same state as a vertical tree.
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)');
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    if (!playing) return;
    timer.current = window.setInterval(() => {
      setYear((y) => {
        if (y >= YEAR_MAX) {
          setPlaying(false);
          return y;
        }
        return y + 1;
      });
    }, 850);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [playing]);

  const yearEvents = useMemo(() => events.filter((e) => yearOf(e.date) === year), [year]);
  const keyYears = useMemo(() => new Set(events.filter((e) => e.key).map((e) => yearOf(e.date)!)), []);
  const eventYears = useMemo(() => new Set(events.map((e) => yearOf(e.date)!)), []);
  const currentGroups = useMemo(
    () => new Set(daewoo.affiliates.filter((a) => a.successor?.current && a.successor.group).map((a) => a.successor!.group!.en)).size,
    [],
  );

  const kpis: { label: string; value: string; eventId: string | null }[] = [
    { value: '1967', label: ko ? '대우실업 설립' : 'Daewoo Industrial founded', eventId: 'evt-1967-03-22-founding' },
    { value: ko ? '2위 · 41개' : 'No. 2 · 41', label: ko ? '1998년 재계 순위 · 계열사' : 'rank and affiliates, 1998', eventId: 'evt-1998-peak' },
    { value: '12', label: ko ? '워크아웃 계열사 · 1999-08-26' : 'affiliates into workout · 1999-08-26', eventId: 'evt-1999-08-26-workout' },
    { value: '2000-04', label: ko ? '그룹 해체' : 'group dissolved', eventId: 'evt-2000-04-group-dissolved' },
    { value: String(currentGroups), label: ko ? '옛 계열사를 가진 현재 그룹·회사 (확인 기록)' : 'groups and companies hold its former companies now (verified)', eventId: null },
  ];

  const pickNode = (id: string) => {
    if (id.startsWith('l-')) return;
    setSelected(id);
    setTab('company');
  };

  return (
    <section className="modern">
      <div className="hero">
        <div className="hero-text">
          <div className="eyebrow">{ko ? '사라진 재벌의 계보 · 서울경제 기사로 확인' : 'Lineage of a vanished conglomerate · verified against Seoul Economic Daily'}</div>
          <h1>{ko ? '대우의 계열사들은 어디로 갔나' : 'Where did Daewoo’s companies go?'}</h1>
          <p>{L(daewoo.summary, lang)}</p>
        </div>
        <div className="kpis">
          {kpis.map((k) => (
            <button
              key={k.label}
              className={`kpi ${k.eventId ? '' : 'static'}`}
              onClick={() => k.eventId && onFilm(k.eventId)}
              disabled={!k.eventId}
              title={k.eventId ? (ko ? '출처 기사 보기' : 'View source article') : undefined}
            >
              <strong>{k.value}</strong>
              {k.eventId && <em>#{eventNo.get(k.eventId)} ▸</em>}
              <span>{k.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="workspace">
        <div className="graph-card">
          <div className="graph-head">
            <div>
              <span className="year-big">{year}</span>
              <span className="graph-title">{ko ? '계보 그래프 · 연말 기준' : 'Lineage graph · as of year end'}</span>
            </div>
            <div className="legend">
              <span><i className="lg lg-group" /> {ko ? '대우그룹 계열' : 'Daewoo Group'}</span>
              <span><i className="lg lg-cred" /> {ko ? '채권단·산업은행' : 'Creditors / KDB'}</span>
              <span><i className="lg lg-buyer" /> {ko ? '인수 그룹' : 'Acquirer'}</span>
              <span><i className="lg lg-unk" /> {ko ? '확인 중 · 마지막 확인' : 'Being verified / last verified'}</span>
            </div>
          </div>
          {narrow ? (
            <LineageList year={year} lang={lang} selected={selected} onSelect={pickNode} />
          ) : (
            <LineageGraph year={year} lang={lang} selected={selected} onSelect={pickNode} onEdgeFilm={(id) => onFilm(id)} />
          )}
        </div>

        <aside className="side">
          <div className="tabs" role="tablist">
            <button className={tab === 'company' ? 'on' : ''} onClick={() => setTab('company')}>
              {ko ? '승계 법인' : 'Successor'}
            </button>
            <button className={tab === 'archivist' ? 'on' : ''} onClick={() => setTab('archivist')}>
              {ko ? 'AI 아키비스트' : 'AI Archivist'}
            </button>
            <button className={tab === 'gaps' ? 'on' : ''} onClick={() => setTab('gaps')}>
              {ko ? `확인 중 ${daewoo.gaps.length}` : `Gaps ${daewoo.gaps.length}`}
            </button>
          </div>
          <div className="side-body">
            {tab === 'company' && <CompanyPanel id={selected} year={year} lang={lang} onFilm={onFilm} onSelect={pickNode} />}
            {tab === 'archivist' && <ArchivistPanel lang={lang} onFilm={onFilm} />}
            {tab === 'gaps' && (
              <ol className="gaps">
                {daewoo.gaps.map((g) => (
                  <li key={g.id}>
                    <span className="badge-pending">{ko ? '확인 중' : 'Being verified'}</span>
                    <strong>{L(g.subject, lang)}</strong>
                    <p>{L(g.why, lang)}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      </div>

      <div className="timebar">
        <button className={`play ${playing ? 'on' : ''}`} onClick={() => {
          if (!playing && year >= YEAR_MAX) setYear(YEAR_MIN);
          setPlaying(!playing);
        }}>
          {playing ? '❚❚' : '▶'} <span>{playing ? (ko ? '정지' : 'Pause') : ko ? '1998→2026 재생' : 'Play 1998→2026'}</span>
        </button>
        <div className="slider">
          <input
            type="range"
            min={YEAR_MIN}
            max={YEAR_MAX}
            step={1}
            value={year}
            onChange={(e) => {
              setPlaying(false);
              setYear(Number(e.target.value));
            }}
            aria-label={ko ? '연도' : 'Year'}
          />
          <div className="ticks">
            {Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MIN + i).map((y) => (
              <button
                key={y}
                className={`tick ${y === year ? 'on' : ''} ${keyYears.has(y) ? 'key' : eventYears.has(y) ? 'ev' : ''}`}
                onClick={() => {
                  setPlaying(false);
                  setYear(y);
                }}
                title={String(y)}
              >
                <i />
                {(y % 4 === 2 || y === YEAR_MAX) && <span>{y}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="year-events">
          {yearEvents.length === 0 ? (
            <div className="no-events">{ko ? `${year}년에 기록된 분기점이 없습니다.` : `No recorded turning point in ${year}.`}</div>
          ) : (
            yearEvents.map((e) => (
              <button key={e.id} className={`ev-card ${e.key ? 'key' : ''}`} onClick={() => onFilm(e.id)}>
                <span className="ev-date">{e.date}</span>
                <span className="ev-title">{L(e.title, lang)}</span>
                <span className="ev-src">#{eventNo.get(e.id)} ▸</span>
              </button>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
