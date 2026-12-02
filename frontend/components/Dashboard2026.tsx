'use client';
/**
 * 2026 다크 인텔리전스 대시보드. 1998 호박색 단말기와 반대로: 깊은 남색 바탕, 차가운 청록·전기 파랑.
 * 위: 실제 집계 카드 · 왼쪽: 나라/결과 필터와 회사 목록 · 가운데: 지식 그래프 · 오른쪽: 근거 인스펙터 · 아래: 연도 슬라이더.
 * 숫자는 모두 데이터에서 계산한다(목업 값 없음).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import type { Lang } from '@/lib/types';
import { PublicRepo, type ArchiveRepo, type Company } from '@/lib/archive/repo';
import { loadRepo } from '@/lib/archive/client-private';
import { FATE_LABEL } from '@/lib/archive/summary';
import { usGap } from '@/lib/archive/global';
import { buildGraph, YEAR0, YEAR_END, type Country } from '@/lib/graph/build';
import { focusNodeForCompany } from '@/lib/graph/focus';
import { eventForNode, nodeForEvent } from '@/lib/graph/link';
import { inspect } from '@/lib/graph/inspector';
import { companySummary } from '@/lib/terminal/commands';
import { buildBranches } from '@/lib/story/model';

import LineageFlow from './dash/LineageFlow';
import EventStrip from './dash/EventStrip';
import InspectorPanel from './dash/InspectorPanel';

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  initialTab?: 'evidence' | 'archivist' | 'gaps';
  /** Stable archive key carried from the 1998 terminal. */
  initialCompanyKey?: string | null;
  /** Back to the arrival layer */
  onBack?: () => void;
}

type CountryF = Country | 'ALL';
type CohortF = 'all' | 'thrived' | 'failed';

const L = (x: { en: string; ko: string }, lang: Lang) => (lang === 'ko' ? x.ko : x.en);

/** Explorer keys of the address: company key, event id, year. Unknown values are dropped later. */
function readExplorerUrl(): { co: string | null; ev: string | null; yr: number | null } {
  if (typeof window === 'undefined') return { co: null, ev: null, yr: null };
  const q = new URLSearchParams(window.location.search);
  const yr = Number(q.get('yr'));
  return { co: q.get('co'), ev: q.get('ev'), yr: Number.isInteger(yr) && yr >= YEAR0 && yr < YEAR_END ? yr : null };
}

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)');
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

export default function Dashboard2026({ lang, onFilm, initialTab, initialCompanyKey, onBack }: Props) {
  const ko = lang === 'ko';
  const narrow = useNarrow();
  /** A shared link (?v=old&co=…&ev=…&yr=…) reopens the same company, event and year. Read once. */
  const initialUrl = useRef(readExplorerUrl());
  const startKey = initialCompanyKey ?? initialUrl.current.co;
  const initialCompany = startKey ? PublicRepo.findCompany(startKey).match : null;
  const [repo, setRepo] = useState<ArchiveRepo>(PublicRepo);
  const [year, setYear] = useState(initialUrl.current.yr ?? YEAR_END);
  const [playing, setPlaying] = useState(false);
  const [country, setCountry] = useState<CountryF>(initialCompany?.country ?? 'KR');
  const [cohort, setCohort] = useState<CohortF>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [railOpen, setRailOpen] = useState(false);
  const initialApplied = useRef<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    let live = true;
    void loadRepo().then((r) => live && setRepo(r));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    timer.current = window.setInterval(() => {
      setYear((y) => {
        if (y >= YEAR_END) {
          setPlaying(false);
          return YEAR_END;
        }
        return y + 1;
      });
    }, 420);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [playing]);

  const graph = useMemo(() => buildGraph(repo, { year, country, cohort: country === 'KR' ? 'all' : cohort }), [repo, year, country, cohort]);
  const nodeById = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  useEffect(() => {
    if (!startKey || initialApplied.current === startKey) return;
    const company = repo.findCompany(startKey).match;
    if (!company) return; // The private archive may still be loading.
    if (country !== company.country) {
      setCountry(company.country);
      setCohort('all');
      return;
    }
    initialApplied.current = startKey;
    // a shared event lights its own node when it belongs to this company; otherwise the company's latest node
    const evNode = initialUrl.current.ev ? nodeForEvent(graph, initialUrl.current.ev) : null;
    setSelected(evNode && nodeById.get(evNode)?.companyKey === company.key ? evNode : focusNodeForCompany(graph, startKey));
  }, [cohort, country, graph, nodeById, startKey, repo]);
  const selNode = selected ? nodeById.get(selected) : undefined;
  // Node ids carry their company (c:/s:/b:/o:<key>…), so moving the year bar before a picked step keeps
  // the company and its evidence even while that step's node is not drawn yet.
  const companyKey = selNode?.companyKey ?? (selected && /^[csbo]:/.test(selected) ? selected.split(':')[1]! : null);
  const insp = useMemo(() => (companyKey ? inspect(repo, companyKey) : null), [repo, companyKey]);

  /** The event being checked: picked on the graph (a step node) or in the evidence panel / event list. */
  const [eventId, setEventId] = useState<string | null>(initialUrl.current.ev);
  // A company without that event (another pick, the private archive arriving) drops it.
  useEffect(() => {
    if (eventId && insp && !insp.events.some((e) => e.id === eventId)) setEventId(null);
  }, [eventId, insp]);
  /** Graph pick: the node's company, and the event that node stands for (lib/graph/link.ts). */
  const selectNode = (nodeId: string | null) => {
    setSelected(nodeId);
    setEventId(nodeId ? eventForNode(graph, nodeId) : null);
  };
  /** Evidence or event-list pick: the event, and its node on the graph when it is this company's. */
  const focusEvent = (id: string | null) => {
    setEventId(id);
    const n = id ? nodeForEvent(graph, id) : null;
    if (n && nodeById.get(n)?.companyKey === companyKey) setSelected(n);
    if (id && narrow) window.requestAnimationFrame(() => document.querySelector('.insp')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };

  // Shareable state (?v=old opens the explorer): company, event and year. replaceState, so moving around
  // the explorer does not fill the browser history; leaving the explorer removes the keys.
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('v', 'old');
    for (const [k, v] of [['co', companyKey], ['ev', eventId], ['yr', year === YEAR_END ? null : String(year)]] as const) {
      if (v) url.searchParams.set(k, v);
      else url.searchParams.delete(k);
    }
    window.history.replaceState(null, '', url);
  }, [companyKey, eventId, year]);
  useEffect(
    () => () => {
      const url = new URL(window.location.href);
      for (const k of ['v', 'co', 'ev', 'yr']) url.searchParams.delete(k);
      window.history.replaceState(null, '', url);
    },
    [],
  );

  // 실제 집계 카드
  const kpi = useMemo(() => {
    const events = repo.allEvents();
    const sources = repo.allSources();
    const kr = repo.companiesIn('KR');
    const roster = repo.roster();
    return {
      krLineage: kr.filter((c) => c.affiliate).length,
      roster: roster?.rows.length ?? null,
      us: repo.companiesIn('US').length,
      events: events.length,
      usEvents: repo.corpus.companies.reduce((n, c) => n + c.events.length, 0),
      usSources: repo.corpus.sources.length,
      unverified: events.filter((e) => !e.verified).length,
      reviewed: events.filter((e) => e.review?.verdict === 'approve').length,
      opened: sources.filter((s) => s.access === 'opened' && s.verified).length,
      sources: sources.length,
      priv: repo.privateConnected,
    };
  }, [repo]);

  const branchesAll = useMemo(() => buildBranches('en', repo), [repo]);
  const stateByKey = useMemo(() => Object.fromEntries(branchesAll.map((b) => [b.key, b.state])), [branchesAll]);
  const group = null;

  const gapsAll = useMemo(
    () => [
      ...repo.group.gaps.map((g) => ({ id: g.id, text: L(g.subject, lang), country: 'KR' as const })),
      ...repo.corpus.companies.flatMap((c) => c.gaps.map((_, i) => ({ id: `${c.id}-gap-${i}`, text: `${c.name} · ${L(usGap(c, i), lang)}`, country: 'US' as const }))),
    ],
    [repo, lang],
  );
  const usGapCount = useMemo(() => gapsAll.filter((g) => g.country === 'US').length, [gapsAll]);
  const privateUnverified = useMemo(() => repo.allEvents().filter((e) => e.origin === 'private' && !e.verified).length, [repo]);

  const laneCompanies: Company[] = useMemo(
    () => graph.lanes.map((l) => repo.findCompany(l.companyKey).match).filter((c): c is Company => !!c),
    [graph, repo],
  );

  const pick = (c: Company) => {
    const out = nodeById.get(`o:${c.key}`);
    selectNode(out ? out.id : `c:${c.key}`);
    // The list closes after a pick: on phones the path reads next; on wide screens the graph gets the
    // list's width back (the list and the graph's own name column showed the same 18 names side by side).
    if (narrow) setFindOpen(false);
    else setRailOpen(false);
  };
  /** Phones: the company list is a fold at the top, open until a company is picked. */
  const [findOpen, setFindOpen] = useState(!startKey);

  const fitKey = `${country}|${cohort}|${narrow}|${railOpen}`; // the company list narrows the graph: fit again (#103)

  return (
    <div className={`dash ${narrow ? 'narrow' : ''} ${!railOpen && !narrow ? 'rail-closed' : ''}`}>
      <section className="dash-explorer-head" aria-label={ko ? '그래프와 근거 탐색' : 'Graph and evidence explorer'}>
        <div className="dx-copy">
          {/* The explorer's one job (2026-12-01, agreed with the team lead): check the record behind an answer. */}
          <span>{ko ? '계보 탐색기 · 기록 확인' : 'Lineage explorer · check the record'}</span>
          <h1>{insp ? L(insp.name, lang) : (ko ? '회사를 고르세요' : 'Choose a company')}</h1>
          <p className="dx-dek">
            {insp
              ? (ko
                  ? `1998 ${L(insp.name, lang)} → 2026 · ${insp.summary.now.state === 'unknown' ? '확인된 기록 없음(미확인)' : L(insp.now, lang)}. ${narrow ? '사건을 누르면 아래에' : '오른쪽에'} 근거와 빈칸이 나옵니다.`
                  : `1998 ${L(insp.name, lang)} → 2026 · ${insp.summary.now.state === 'unknown' ? 'no verified record (unverified)' : L(insp.now, lang)}. Pick an event to see its sources and gaps ${narrow ? 'below' : 'on the right'}.`)
              : (ko ? '회사를 고르면 1998년부터 지금까지의 사건을 근거와 함께 확인합니다.' : 'Pick a company to check its events from 1998 to now against their sources.')}
          </p>
          {/* the whole archive's totals (Korea + U.S.), folded: the picked company comes first; nothing is dropped from them */}
          <details className="dx-totals">
            <summary>{ko ? '아카이브 전체 집계 (한국 + 미국)' : 'Archive totals (Korea + U.S.)'}</summary>
            <p className="num">{ko ? `사건 ${kpi.events}건(한국 ${kpi.events - kpi.usEvents} + 미국 ${kpi.usEvents}) · 출처 ${kpi.sources}건 중 ${kpi.opened}건 열람(한국 ${kpi.sources - kpi.usSources} + 미국 ${kpi.usSources}) · 빈칸 ${gapsAll.length + privateUnverified}(한국 ${gapsAll.length - usGapCount} + 미국 ${usGapCount})` : `${kpi.events} events (Korea ${kpi.events - kpi.usEvents} + U.S. ${kpi.usEvents}) · ${kpi.opened} of ${kpi.sources} sources opened (Korea ${kpi.sources - kpi.usSources} + U.S. ${kpi.usSources}) · ${gapsAll.length + privateUnverified} gaps (Korea ${gapsAll.length - usGapCount} + U.S. ${usGapCount})`}</p>
            <p className="num">{ko ? `열람 확인 = 인용한 출처 쪽을 열어 봤다는 뜻입니다. 편집자가 내용을 읽는 검수는 아직 시작 전이라 검수 완료 ${kpi.reviewed}건입니다. 사건이 틀렸다는 뜻이 아니라 검수 대기입니다.` : `Opened = the cited source page was opened. An editor has not started reading the content yet, so ${kpi.reviewed} events are marked reviewed. That means review is pending, not that any event is wrong.`}</p>
          </details>
        </div>
        {/* One row of labelled buttons. Time is played from the bar at the bottom only (it was in two places). */}
        <div className="dx-actions">
          {onBack && <button className="dx-back" onClick={onBack}>← {ko ? '2026 화면으로' : 'Back to the 2026 view'}</button>}
          {!narrow && <button aria-pressed={railOpen} onClick={() => setRailOpen((open) => !open)}>{railOpen ? (ko ? '회사 목록 닫기' : 'Hide companies') : (ko ? '회사 찾기' : 'Find a company')}</button>}
        </div>
      </section>

      {narrow && (
        <button type="button" className="dash-find" aria-expanded={findOpen} onClick={() => setFindOpen((o) => !o)}>
          <span>{ko ? '회사 찾기' : 'Find a company'}</span>
          <small>{insp ? L(insp.name, lang) : ko ? `${laneCompanies.length}곳` : `${laneCompanies.length} companies`}</small>
          <b aria-hidden>{findOpen ? '▴' : '▾'}</b>
        </button>
      )}
      {(railOpen || (narrow && findOpen)) && <nav className="dash-rail" aria-label={ko ? '필터와 회사 목록' : 'Filters and companies'}>
        <div className="rail-group">
          <span className="rail-k">{ko ? '나라' : 'Country'}</span>
          <div className="seg2" role="group">
            {(['ALL', 'KR', 'US'] as CountryF[]).map((c) => (
              <button key={c} className={country === c ? 'on' : ''} aria-pressed={country === c} onClick={() => setCountry(c)}>
                {c === 'ALL' ? (ko ? '둘 다' : 'Both') : c === 'KR' ? (ko ? '한국' : 'Korea') : ko ? '미국' : 'US'}
              </button>
            ))}
          </div>
        </div>
        {country !== 'KR' && (
          <div className="rail-group">
            <span className="rail-k">{ko ? '미국 사례' : 'U.S. cases'}</span>
            <div className="seg2" role="group">
              {(['all', 'thrived', 'failed'] as CohortF[]).map((c) => (
                <button key={c} className={cohort === c ? 'on' : ''} aria-pressed={cohort === c} onClick={() => setCohort(c)}>
                  {c === 'all' ? (ko ? '전체' : 'All') : c === 'failed' ? (ko ? 'Chapter 11 있음' : 'Chapter 11 filed') : ko ? 'Chapter 11 없음' : 'No Chapter 11'}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="rail-legend" aria-hidden>
          <span><i className="lg-entity" /> {ko ? '[법인] 회사 자체 변화' : '[ENTITY] the company changed'}</span>
          <span><i className="lg-business" /> {ko ? '[사업] 사업이 다른 회사로' : '[BUSINESS] a business moved'}</span>
          <span><i className="lg-unv" /> {ko ? '근거 미확인' : 'unverified'}</span>
        </div>
        <ul className="rail-list">
          {laneCompanies.map((c) => {
            const s = companySummary(c, repo);
            const on = insp?.key === c.key;
            return (
              <li key={c.key}>
                <button className={on ? 'on' : ''} onClick={() => pick(c)} aria-current={on ? 'true' : undefined}>
                  <span className={`fate-dot fate-${s.fate}`} title={L(FATE_LABEL[s.fate], lang)} />
                  <span className="rl-name">{ko || !c.name_en ? c.name_ko : c.name_en}</span>
                  <span className="rl-meta num">{c.country}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>}

      <section className="dash-graph" aria-label={ko ? '계보 지식 그래프' : 'Lineage knowledge graph'}>
        {narrow ? (
          <>
            {/* Phones, in reading order: the answer (header), this path, the picked event's evidence, time. */}
            <EventStrip lang={lang} data={insp} onFilm={(id) => onFilm(id)} group={group} onPick={(key) => { const c = PublicRepo.findCompany(key).match ?? null; if (c) pick(c); }} focusEventId={eventId} onEvent={focusEvent} year={year} />
          </>
        ) : (
          <>
            <div className="dg-flow">
              <ReactFlowProvider>
                <LineageFlow graph={graph} lang={lang} selected={selected && nodeById.has(selected) ? selected : null} onSelect={selectNode} year={year} fitKey={fitKey} stateByKey={stateByKey} stateFilter={null} focusCompany={companyKey} />
              </ReactFlowProvider>
            </div>
            {/* Wide screens: no event strip under the graph. The same events are on the graph and, with their
                sources, in the evidence panel on the right; three copies made the screen feel repeated. */}
          </>
        )}
      </section>

      <InspectorPanel initialTab={initialTab} lang={lang} data={insp} gapsAll={gapsAll} privateUnverified={privateUnverified} onFilm={(id, i) => onFilm(id, i)} focusEventId={eventId} onFocusEvent={focusEvent} year={year} />

      <footer className="dash-time">
        <button className="play" onClick={() => (year >= YEAR_END && !playing ? (setYear(YEAR0), setPlaying(true)) : setPlaying((p) => !p))} aria-label={playing ? 'Pause' : 'Play 1998 to 2026'}>
          {playing ? '❚❚' : '▶'}
        </button>
        <div className="time-track">
          <input
            type="range"
            min={YEAR0}
            max={YEAR_END}
            value={year}
            onChange={(e) => {
              setPlaying(false);
              setYear(Number(e.target.value));
            }}
            aria-label={ko ? '연도' : 'Year'}
            aria-valuetext={String(year)}
          />
          {/* marks at the years the story turns on: the 2000 break-up, 2010, the 2019 renames, today */}
          <div className="time-ticks">
            {[2000, 2010, 2019, YEAR_END].map((y) => (
              <button
                key={y}
                type="button"
                className={year === y ? 'on' : ''}
                style={{ left: `${((y - YEAR0) / (YEAR_END - YEAR0)) * 100}%` }}
                aria-label={ko ? `${y}년으로 이동` : `Go to ${y}`}
                onClick={() => {
                  setPlaying(false);
                  setYear(y);
                }}
              >
                {y}
              </button>
            ))}
          </div>
        </div>
        <span className="num time-label">
          {YEAR0} → <b>{year}</b>
        </span>
        <span className="time-meta num">
          {(() => {
            // Lines are not all events: a line that carries an event id is a change; the rest only connect the group and the current state.
            const evLines = graph.edges.filter((e) => e.eventId);
            const drawn = new Set(evLines.map((e) => e.eventId)).size;
            const total = country === 'KR' ? kpi.events - kpi.usEvents : country === 'US' ? kpi.usEvents : kpi.events;
            const who = country === 'KR' ? { ko: '한국', en: 'Korea' } : country === 'US' ? { ko: '미국', en: 'U.S.' } : { ko: '전체', en: 'all' };
            const links = graph.edges.length - evLines.length;
            return ko
              ? `노드 ${graph.nodes.length} · 선 ${graph.edges.length} = 사건 선 ${evLines.length}(${who.ko} 사건 ${total}건 중 ${drawn}건) + 연결 선 ${links}`
              : `nodes ${graph.nodes.length} · lines ${graph.edges.length} = ${evLines.length} event lines (${drawn} of ${total} ${who.en} events) + ${links} links`;
          })()}
        </span>
      </footer>
    </div>
  );
}
