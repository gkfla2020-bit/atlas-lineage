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
import { inspect } from '@/lib/graph/inspector';
import { companySummary } from '@/lib/terminal/commands';
import LineageFlow from './dash/LineageFlow';
import InspectorPanel from './dash/InspectorPanel';

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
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

export default function Dashboard2026({ lang, onFilm }: Props) {
  const ko = lang === 'ko';
  const narrow = useNarrow();
  const [repo, setRepo] = useState<ArchiveRepo>(PublicRepo);
  const [year, setYear] = useState(YEAR_END);
  const [playing, setPlaying] = useState(false);
  const [country, setCountry] = useState<CountryF>('ALL');
  const [cohort, setCohort] = useState<CohortF>('all');
  const [selected, setSelected] = useState<string | null>('o:daewoo-shipbuilding');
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

  const gapsAll = useMemo(
    () => [
      ...repo.group.gaps.map((g) => ({ id: g.id, text: `${g.id} · ${L(g.subject, lang)}`, country: 'KR' as const })),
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

  const fitKey = `${country}|${cohort}|${narrow}`;

  return (
    <div className={`dash ${narrow ? 'narrow' : ''}`}>
      <section className="dash-kpis" aria-label={ko ? '집계' : 'Totals'}>
        <div className="kpi-card">
          <span className="kpi-k">{ko ? '대우 계보 기록' : 'Daewoo lineage records'}</span>
          <b className="num">{kpi.krLineage}</b>
          <span className="kpi-s">{kpi.roster ? (ko ? `1998 명단 ${kpi.roster}곳 연결(로컬)` : `1998 roster ${kpi.roster} (local)`) : ko ? '1998 명단 37곳(비공개)' : '1998 roster 37 (private)'}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-k">{ko ? '미국 비교군' : 'US comparison'}</span>
          <b className="num">{kpi.us}</b>
          <span className="kpi-s">SEC EDGAR · {ko ? '흥 5 / 망 5' : '5 thrived / 5 failed'}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-k">{ko ? '사건' : 'Events'}</span>
          <b className="num">{kpi.events}</b>
          <span className="kpi-s">{ko ? `미확인 ${kpi.unverified}` : `unverified ${kpi.unverified}`}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-k">{ko ? '출처 열람 확인' : 'Sources opened'}</span>
          <b className="num">
            {kpi.opened}
            <small>/{kpi.sources}</small>
          </b>
          <span className="kpi-s">{ko ? `내용 검수 완료 ${kpi.reviewed}건` : `content-reviewed ${kpi.reviewed}`}</span>
        </div>
        <div className="kpi-card warn">
          <span className="kpi-k">{ko ? '빈칸(근거 부재)' : 'Gaps (no evidence)'}</span>
          <b className="num">{gapsAll.length + privateUnverified}</b>
          <span className="kpi-s">{ko ? '지어내지 않고 비워 둠' : 'left blank, never guessed'}</span>
        </div>
        <div className="kpi-card brand">
          <span className="kpi-k">ATLAS LINEAGE · 2026</span>
          <b className="dash-year num">{year}</b>
          <span className="kpi-s">{kpi.priv ? (ko ? '비공개 리서치 연결됨(로컬 전용)' : 'private research connected (local)') : ko ? '공개 데이터' : 'public data'}</span>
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
            <span className="rail-k">{ko ? '미국 결과' : 'US cohort'}</span>
            <div className="seg2" role="group">
              {(['all', 'thrived', 'failed'] as CohortF[]).map((c) => (
                <button key={c} className={cohort === c ? 'on' : ''} aria-pressed={cohort === c} onClick={() => setCohort(c)}>
                  {c === 'all' ? (ko ? '전체' : 'All') : c === 'thrived' ? (ko ? '흥함' : 'Thrived') : ko ? '망함' : 'Failed'}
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
          <div className="dash-narrow-note">{ko ? '좁은 화면에서는 그래프 대신 왼쪽 목록과 오른쪽 근거로 봅니다.' : 'On narrow screens, use the list and the evidence panel.'}</div>
        ) : (
          <ReactFlowProvider>
            <LineageFlow graph={graph} lang={lang} selected={selected && nodeById.has(selected) ? selected : null} onSelect={setSelected} year={year} fitKey={fitKey} />
          </ReactFlowProvider>
        )}
      </main>

      <InspectorPanel lang={lang} data={insp} gapsAll={gapsAll} privateUnverified={privateUnverified} onFilm={(id) => onFilm(id)} />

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
