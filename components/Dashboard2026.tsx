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
import { buildGraph, YEAR0, YEAR_END, type Country } from '@/lib/graph/build';
import { focusNodeForCompany } from '@/lib/graph/focus';
import { inspect } from '@/lib/graph/inspector';
import { companySummary } from '@/lib/terminal/commands';
import { buildBranches, countStates } from '@/lib/story/model';

const STATE_LABEL = {
  live: { en: 'still here', ko: '아직 여기에' },
  last: { en: 'last known', ko: '마지막 확인' },
  ended: { en: 'ended', ko: '끝남' },
  gap: { en: 'empty seat (no record)', ko: '빈자리 (기록 없음)' },
} as const;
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
  const initialCompany = initialCompanyKey ? PublicRepo.findCompany(initialCompanyKey).match : null;
  const [repo, setRepo] = useState<ArchiveRepo>(PublicRepo);
  const [year, setYear] = useState(YEAR_END);
  const [playing, setPlaying] = useState(false);
  const [country, setCountry] = useState<CountryF>(initialCompany?.country ?? 'KR');
  const [cohort, setCohort] = useState<CohortF>('all');
  const [selected, setSelected] = useState<string | null>(null);
  // The old-name-to-new-name list repeats the arrival screen, so it opens only after a state chip is pressed.
  const [chipUsed, setChipUsed] = useState(false);
  const [stateFilter, setStateFilter] = useState<'live' | 'last' | 'ended' | 'gap' | null>(initialCompany ? null : 'live');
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
    if (!initialCompanyKey || initialApplied.current === initialCompanyKey) return;
    const company = repo.findCompany(initialCompanyKey).match;
    if (!company) return; // The private archive may still be loading.
    if (country !== company.country) {
      setCountry(company.country);
      setCohort('all');
      setStateFilter(null);
      return;
    }
    initialApplied.current = initialCompanyKey;
    setStateFilter(null);
    setSelected(focusNodeForCompany(graph, initialCompanyKey));
  }, [cohort, country, graph, initialCompanyKey, repo]);
  const selNode = selected ? nodeById.get(selected) : undefined;
  const companyKey = selNode?.companyKey ?? (selected?.startsWith('c:') ? selected.slice(2) : null);
  const insp = useMemo(() => (companyKey ? inspect(repo, companyKey) : null), [repo, companyKey]);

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
      unverified: events.filter((e) => !e.verified).length,
      reviewed: events.filter((e) => e.review?.verdict === 'approve').length,
      opened: sources.filter((s) => s.access === 'opened' && s.verified).length,
      sources: sources.length,
      priv: repo.privateConnected,
    };
  }, [repo]);

  // 이야기 화면(신호 지도)과 같은 분류와 같은 숫자: lib/story/model.ts
  const branchesAll = useMemo(() => buildBranches('en', repo), [repo]);
  const sig = useMemo(() => countStates(branchesAll), [branchesAll]);
  const total = branchesAll.length;
  const branchesLang = useMemo(() => buildBranches(lang, repo), [lang, repo]);
  const group = useMemo(
    () => (stateFilter ? { state: stateFilter, items: branchesLang.filter((b) => b.state === stateFilter).map((b) => ({ key: b.key, from: b.from, to: b.to, asOf: b.asOf })) } : null),
    [stateFilter, branchesLang],
  );
  const stateByKey = useMemo(() => Object.fromEntries(branchesAll.map((b) => [b.key, b.state])), [branchesAll]);

  const gapsAll = useMemo(
    () => [
      ...repo.group.gaps.map((g) => ({ id: g.id, text: L(g.subject, lang), country: 'KR' as const })),
      ...repo.corpus.companies.flatMap((c) => c.gaps.map((t, i) => ({ id: `${c.id}-gap-${i}`, text: `${c.name} · ${t}`, country: 'US' as const }))),
    ],
    [repo, lang],
  );
  const privateUnverified = useMemo(() => repo.allEvents().filter((e) => e.origin === 'private' && !e.verified).length, [repo]);

  const laneCompanies: Company[] = useMemo(
    () => graph.lanes.map((l) => repo.findCompany(l.companyKey).match).filter((c): c is Company => !!c),
    [graph, repo],
  );

  const pick = (c: Company) => {
    const out = nodeById.get(`o:${c.key}`);
    setSelected(out ? out.id : `c:${c.key}`);
  };

  // A selected company outside the chosen state would be dimmed: drop the filter then.
  useEffect(() => {
    if (!selected || !stateFilter) return;
    const k = nodeById.get(selected)?.companyKey;
    if (k && stateByKey[k] !== stateFilter) setStateFilter(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const fitKey = `${country}|${cohort}|${narrow}`;

  return (
    <div className={`dash ${narrow ? 'narrow' : ''}`}>
      <section className="dash-hero" aria-label={ko ? '도착: 대우의 지금' : 'Arrival: where Daewoo is now'}>
        <div className="dh-copy">
          <h1>
            {ko
              ? <span className="sent">대우그룹 {total}개 조각, 줄마다 기사 근거</span>
              : <span className="sent">Daewoo Group: {total} pieces, each with its record</span>}
          </h1>
          <p className="dh-meta num">
            {ko
              ? `줄마다 당시 기사 출처 · 사건 ${kpi.events} · 열람한 출처 ${kpi.opened}/${kpi.sources} · 기록된 빈칸 ${gapsAll.length + privateUnverified} · 투자 자문이 아닌 기록입니다`
              : `Every line cites an article · ${kpi.events} events · ${kpi.opened}/${kpi.sources} sources opened · ${gapsAll.length + privateUnverified} gaps recorded · a record, not investment advice`}
          </p>
        </div>
        {onBack && (
          <button className="dh-back" onClick={onBack}>
            ← {ko ? '도착 화면으로' : 'Back to the arrival'}
          </button>
        )}
        <button className="dh-play" onClick={() => { setSelected(null); setYear(YEAR0); setPlaying(true); }}>
          ▶ {ko ? '1998 → 2026 재생' : 'Watch 1998 → 2026'}
        </button>
        <div className="dh-bar" role="group" aria-label={ko ? '상태별 계열사' : 'Companies by state'}>
          {(['live', 'last', 'ended', 'gap'] as const).map((st) => (
            <button
              key={st}
              className={`dh-seg s-${st} ${stateFilter === st ? 'on' : ''}`}
              style={{ flexGrow: Math.max(sig[st], 1) }}
              aria-pressed={stateFilter === st}
              onClick={() => { setChipUsed(true); setStateFilter(stateFilter === st ? null : st); setSelected(null); }}
            >
              <b className="num">{sig[st]}</b>
              <span>{ko ? STATE_LABEL[st].ko : STATE_LABEL[st].en}</span>
            </button>
          ))}
        </div>
      </section>

      <nav className="dash-rail" aria-label={ko ? '필터와 회사 목록' : 'Filters and companies'}>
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
      </nav>

      <main className="dash-graph" aria-label={ko ? '계보 지식 그래프' : 'Lineage knowledge graph'}>
        {narrow ? (
          <>
            <div className="dash-narrow-note">{ko ? '좁은 화면에서는 그래프 대신 목록에서 회사를 고르면 아래에 이야기가 나옵니다.' : 'On narrow screens, pick a company from the list and its story reads below.'}</div>
            <EventStrip lang={lang} data={insp} onFilm={(id) => onFilm(id)} group={chipUsed ? group : null} onPick={(key) => { const c = PublicRepo.findCompany(key).match ?? null; if (c) pick(c); }} />
          </>
        ) : (
          <>
            <div className="dg-flow">
              <ReactFlowProvider>
                <LineageFlow graph={graph} lang={lang} selected={selected && nodeById.has(selected) ? selected : null} onSelect={setSelected} year={year} fitKey={fitKey} stateByKey={stateByKey} stateFilter={stateFilter} />
              </ReactFlowProvider>
            </div>
            <EventStrip lang={lang} data={insp} onFilm={(id) => onFilm(id)} group={chipUsed ? group : null} onPick={(key) => { const c = PublicRepo.findCompany(key).match ?? null; if (c) pick(c); }} />
          </>
        )}
      </main>

      <InspectorPanel initialTab={initialTab} lang={lang} data={insp} gapsAll={gapsAll} privateUnverified={privateUnverified} onFilm={(id) => onFilm(id)} />

      <footer className="dash-time">
        <button className="play" onClick={() => (year >= YEAR_END && !playing ? (setYear(YEAR0), setPlaying(true)) : setPlaying((p) => !p))} aria-label={playing ? 'Pause' : 'Play 1998 to 2026'}>
          {playing ? '❚❚' : '▶'}
        </button>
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
        <span className="num time-label">
          {YEAR0} → <b>{year}</b>
        </span>
        <span className="time-meta num">
          {ko ? '노드' : 'nodes'} {graph.nodes.length} · {ko ? '엣지(사건)' : 'edges (events)'} {graph.edges.length}
        </span>
      </footer>
    </div>
  );
}
