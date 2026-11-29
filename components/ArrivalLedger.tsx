'use client';
/**
 * 2026 arrival (act 3): a newspaper correction. "Daewoo was reported dead in 1999. Of its 18 pieces, 8 are alive."
 * Poster numerals on the left, the 18 pieces as notices on the right, each with a 1998-to-2026 lifespan bar.
 * The graph, source ledger and Ask live one layer down ("Explore"). Data comes from the same model as the signal view.
 */
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { L } from '@/lib/archive/load';
import { PublicRepo } from '@/lib/archive/repo';
import { buildBranches, countStates, type State } from '@/lib/story/model';
import { inspect } from '@/lib/graph/inspector';
import './arrival.css';

const STATES: State[] = ['live', 'last', 'ended', 'gap'];
const HEAD: Record<State, { en: string; ko: string }> = {
  live: { en: 'Still here', ko: '아직 여기에' },
  last: { en: 'Last known', ko: '마지막으로 확인된 곳' },
  ended: { en: 'Ended', ko: '끝난 곳' },
  gap: { en: 'Empty seats (no record)', ko: '빈자리 (기록 없음)' },
};
/** Display-only shortening so the longest names fit one line; the full name stays in the tooltip. */
const shortName = (s: string) => s.replace(/ Engineering$/, '').replace(/ aviation division$/, ' aviation');
const LEGEND: { k: string; sym: string; en: string; ko: string }[] = [
  { k: 'live', sym: '●', en: 'Confirmed in 2026: still here', ko: '2026년에 확인됨: 아직 여기에' },
  { k: 'last', sym: '○', en: 'Last confirmed here, not since', ko: '여기까지만 확인됨, 이후는 모름' },
  { k: 'end', sym: '✕', en: 'Wound up', ko: '청산으로 끝남' },
  { k: 'gap', sym: '┄', en: 'No record after this point', ko: '이 뒤로는 기록 없음' },
  { k: 'own', sym: '◇', en: 'Owner changed that year', ko: '그 해에 주인이 바뀜' },
  { k: 'tick', sym: '╷', en: 'Another recorded event', ko: '그 밖의 기록된 사건' },
  { k: 'pre', sym: '╌', en: 'Still part of its parent', ko: '아직 모회사의 일부' },
];
const Y0 = 1998, Y1 = 2026;
const pos = (y: number) => ((Math.min(Math.max(y, Y0), Y1) - Y0) / (Y1 - Y0)) * 100;

/** Counts up once so the first second has a beat. Respects reduced motion. */
function useCount(target: number, ms = 900, delay = 0, active = true) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(target); return; }
    const t0 = performance.now() + delay;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.max(Math.min((t - t0) / ms, 1), 0);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, delay, active]);
  return n;
}

interface Props {
  lang: Lang;
  onFilm: (eventId: string) => void;
  onExplore: () => void;
  onAsk: () => void;
  /** Run a terminal command (switches to the 1998 terminal). */
  onTerminal?: (cmd: string) => void;
}

export default function ArrivalLedger({ lang, onFilm, onExplore, onAsk, onTerminal }: Props) {
  const ko = lang === 'ko';
  const branches = useMemo(() => buildBranches(lang, PublicRepo, 60), [lang]);
  const counts = useMemo(() => countStates(branches), [branches]);
  const total = branches.length;
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [filter, setFilter] = useState<State | null>(null);
  const insp = useMemo(() => (selected ? inspect(PublicRepo, selected) : null), [selected]);
  // First visit in a session (or ?intro=1): a short opening that starts once the terminal-to-2026 morph has finished.
  // The stem grows in the dark, forks into the 18 pieces, then the numeral and headline arrive. Click to skip.
  const [phase, setPhase] = useState<'wait' | 'intro' | 'done'>('done');
  const [played, setPlayed] = useState(false); // the opening has started; its class stays so nothing restarts when it ends
  const [skipped, setSkipped] = useState(false);
  useEffect(() => {
    const force = new URLSearchParams(window.location.search).get('intro') === '1';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seen = false;
    try { seen = window.sessionStorage.getItem('atlas.arrival.seen') === '1'; } catch { /* ignore */ }
    if ((!force && seen) || reduce) return;
    setPhase('wait');
    let n = 0;
    let end = 0;
    const poll = window.setInterval(() => {
      n++;
      if (!document.querySelector('.morph') || n > 80) {
        window.clearInterval(poll);
        try { window.sessionStorage.setItem('atlas.arrival.seen', '1'); } catch { /* ignore */ }
        // a held beat of stillness (ma) between the transition and the opening
        end = window.setTimeout(() => {
          setPhase('intro');
          setPlayed(true);
          end = window.setTimeout(() => setPhase('done'), 7600);
        }, 700);
      }
    }, 80);
    return () => { window.clearInterval(poll); window.clearTimeout(end); };
  }, []);
  const intro = played || phase === 'wait';
  // The fan: one root point forks into the four states, then into the 18 pieces. Drawn from the real row positions.
  const chartRef = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geo>({ h: 0, groups: [], byKey: {}, barL: 0, barW: 0 });
  useLayoutEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    const measure = () => {
      const top = el.getBoundingClientRect().top;
      const groups = [...el.querySelectorAll<HTMLElement>('.ar-group')].map((g) => {
        const h2 = g.querySelector('h2')!.getBoundingClientRect();
        const rows = [...g.querySelectorAll<HTMLElement>('.ar-row > button')].map((r) => {
          const b = r.getBoundingClientRect();
          return b.top + b.height / 2 - top;
        });
        return { st: (g.className.match(/s-(live|last|ended|gap)/)?.[1] ?? 'gap') as State, y: h2.top + h2.height / 2 - top, rows };
      });
      const byKey: Record<string, number> = {};
      el.querySelectorAll<HTMLElement>('.ar-row').forEach((r) => {
        const b = r.querySelector('button')!.getBoundingClientRect();
        byKey[r.dataset.key ?? ''] = b.top + b.height / 2 - top;
      });
      const bar = el.querySelector<HTMLElement>('.ar-bar')?.getBoundingClientRect();
      const left = el.getBoundingClientRect().left;
      setGeo({ h: el.getBoundingClientRect().height, groups, byKey, barL: bar ? bar.left - left : 0, barW: bar?.width ?? 0 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [filter, selected, ko, phase]);
  // Playback: the cursor moves 1998 to 2026; each bar draws up to the cursor and a name appears when its last recorded change is reached.
  const [year, setYear] = useState(Y1);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setYear((y) => {
        if (y >= Y1) { window.clearInterval(id); setPlaying(false); return Y1; }
        return y + 1;
      });
    }, 360);
    return () => window.clearInterval(id);
  }, [playing]);
  const play = () => { if (phase !== 'done') { setSkipped(true); setPhase('done'); } if (year >= Y1) setYear(Y0); setPlaying((p) => !p); };
  const cursor = pos(year);
  const running = year < Y1;
  // Real structure from the archive: when a piece split off a parent, and the years its owner changed.
  const owners = useMemo(() => {
    const m: Record<string, number[]> = {};
    for (const b of branches) m[b.key] = (inspect(PublicRepo, b.key)?.events ?? []).filter((e) => e.ownerChange).map((e) => Number(e.date.slice(0, 4))).filter((y) => Number.isFinite(y));
    return m;
  }, [branches]);
  const parentOf = useMemo(() => {
    const m: Record<string, { parent: string; year: number }> = {};
    for (const c of PublicRepo.companiesIn('KR')) {
      const pid = c.affiliate?.parentId;
      if (!pid) continue;
      const p = PublicRepo.findCompany(pid).match?.affiliate;
      const sp = p?.transitions.find((t) => t.type === 'split');
      m[c.key] = { parent: pid, year: sp ? Number(sp.date.slice(0, 4)) : 2000 };
    }
    return m;
  }, []);
  const alive = useCount(counts.live, intro ? 1800 : 900, intro ? 3500 : 0, phase !== 'wait');
  const base = intro ? 2000 : 300;
  const step = intro ? 90 : 45;

  const notice = (b: (typeof branches)[number]) => {
    const asOf = b.asOf ? b.asOf.slice(0, 7) : '';
    if (b.state === 'live') return ko ? <>지금은 <strong>{b.to}</strong>. {asOf} 확인.</> : <>Now <strong>{b.to}</strong>. Confirmed {asOf}.</>;
    if (b.state === 'last') return ko ? <>마지막으로 알려진 이름은 <strong>{b.to}</strong>({asOf}). 이후 확인 없음.</> : <>Last known as <strong>{b.to}</strong> ({asOf}). Not re-confirmed since.</>;
    if (b.state === 'ended') return ko ? <>{asOf} 청산. 이어받은 곳은 없습니다.</> : <>Wound up {asOf}. No one took it over.</>;
    return ko ? <>기록이 없습니다. 이 자리는 비워 둡니다.</> : <>No record. We leave this place empty.</>;
  };

  return (
    <div className={`arrival ${phase === 'wait' ? 'wait' : ''} ${played && !skipped ? 'intro' : ''} ${skipped ? 'skip' : ''}`} onClick={() => { if (phase !== 'done') { setSkipped(true); setPhase('done'); } }}>
      {phase === 'intro' && !skipped && <div className="ar-curtain" aria-hidden />}
      <div className="arrival-in">
        <div className="ar-mast">
          <span>{ko ? '같은 기록, 지금의 읽기' : 'The same record, read today'}</span>
          <span>{ko ? '서울경제신문 기록 원장 · 대우그룹 1998 → 2026' : 'Seoul Economic Daily record · Daewoo Group, 1998 to 2026'}</span>
        </div>
        <div className="ar-body">
          <aside className="ar-poster">
            <button className={`ar-big ${filter === 'live' ? 'on' : ''}`} aria-pressed={filter === 'live'} onClick={() => setFilter(filter === 'live' ? null : 'live')}>
              <b className="num">{alive}</b>
              <span>{ko ? `/ ${total}곳이 아직 여기에 있다` : `of ${total} are still here`}</span>
            </button>
            <div className="ar-small">
              {(['last', 'ended', 'gap'] as State[]).map((st) => (
                <button key={st} className={filter === st ? 'on' : ''} aria-pressed={filter === st} onClick={() => setFilter(filter === st ? null : st)}>
                  <b className="num">{counts[st]}</b>
                  <span>{ko ? HEAD[st].ko : HEAD[st].en}</span>
                </button>
              ))}
            </div>
            <dl className="ar-legend" aria-label={ko ? '기호 설명' : 'How to read the marks'}>
              <dt>{ko ? '읽는 법' : 'How to read'}</dt>
              {LEGEND.map((l) => (
                <div key={l.k} className="ar-lg">
                  <dd className={`ar-sym ${l.k}`} aria-hidden>{l.sym}</dd>
                  <dd className="ar-lgt">{ko ? l.ko : l.en}</dd>
                </div>
              ))}
              <dd className="ar-lgn">{ko ? '숫자를 누르면 걸러 보고, 이름을 누르면 기록을 읽습니다. 숫자는 추정이 아니라 아카이브에 기록된 건수입니다.' : 'Press a number to filter, a name to read its record. Counts are records in the archive, not estimates.'}</dd>
            </dl>
            <div className="ar-links">
              <button onClick={onExplore}>{ko ? '그래프와 출처 더 파보기' : 'Explore the graph and sources'} <span aria-hidden>→</span></button>
              <button onClick={onAsk}>{ko ? '아카이브에 묻기' : 'Ask the archive'} <span aria-hidden>✦</span></button>
            </div>
            <p className="ar-stamp num">{ko ? '2026-11-29 기준 · 출처 56건 · 사건 62건' : 'As of 2026-11-29 · 56 sources · 62 events'}</p>
          </aside>
          <main className="ar-main">
            <h1>
              {ko ? <>1999년, 끝났다고들 했다.</> : <>In 1999 it was said to be over.</>}
            </h1>
            <p className="ar-dek">{ko ? '조각마다 당시 기사가 붙습니다. 기록이 없는 곳은 지어내지 않고 비워 둡니다.' : 'Each piece cites the article of the time. Where the archive has no record, we leave it blank.'}</p>
            <div className="ar-chart" key={filter ?? 'all'} ref={chartRef}>
              <Fan geo={geo} lead={intro ? 1.3 : 0} />
              <Forks geo={geo} branches={branches} year={year} focus={hover ?? selected} />
              <div className="ar-root" aria-hidden><i /><span className="num">{ko ? '대우그룹 1998' : 'Daewoo Group 1998'}</span></div>
              <div className="ar-axisrow" aria-hidden>
                <button className="ar-play" onClick={play} aria-label={ko ? '1998에서 2026까지 재생' : 'Play 1998 to 2026'}>
                  {playing ? '❚❚' : '▶'} <span>{ko ? '1998 → 2026 재생' : 'Watch 1998 → 2026'}</span>
                </button>
                <span className="ar-axis num"><i style={{ left: 0 }}>1998</i><i style={{ left: `${pos(2010)}%` }}>2010</i><i style={{ right: 0 }}>2026</i></span>
                <span className={`ar-year num ${running ? 'on' : ''}`}>{running ? year : ''}</span>
              </div>
              {STATES.filter((st) => !filter || filter === st).map((st) => (
                <section key={st} className={`ar-group s-${st}`}>
                  <h2><span>{ko ? HEAD[st].ko : HEAD[st].en}</span><span className="num">{counts[st]}</span></h2>
                  {branches.filter((b) => b.state === st).map((b, i) => {
                    const end = st === 'live' ? 100 : st === 'gap' ? 0 : pos(Number((b.asOf ?? '2005').slice(0, 4)));
                    const last = Math.max(0, ...[...b.years].map(Number).filter((y) => y >= Y0 && y <= Y1));
                    const shown = !running || year >= last;
                    const result =
                      st === 'live' ? <><span className="ar-arrow">→</span> <strong title={b.to}>{b.to.replace(/ \(KAI\)$/, '')}</strong>{owners[b.key]?.length ? <em className="ar-yr num"> {Math.max(...owners[b.key]!)}</em> : null}</>
                      : st === 'last' ? <><strong>{b.to}</strong> <em>{b.asOf?.slice(0, 4)}</em></>
                      : st === 'ended' ? <em>{ko ? `${b.asOf?.slice(0, 4)} 청산` : `liquidated ${b.asOf?.slice(0, 4)}`}</em>
                      : <em>{ko ? '행방 불명' : 'unknown'}</em>;
                    return (
                      <Fragment key={b.key}>
                        <article data-key={b.key} onMouseEnter={() => setHover(b.key)} onMouseLeave={() => setHover(null)} className={`ar-row ${selected === b.key ? 'open' : ''}`} style={{ animationDelay: `${base + i * step}ms` }}>
                          <button onClick={() => setSelected(selected === b.key ? null : b.key)} aria-expanded={selected === b.key}>
                            <span className="ar-name" title={b.from}>{shortName(b.from)}</span>
                            <span className={`ar-bar s-${st} ${running ? 'cut' : ''}`} aria-hidden style={{ animationDelay: `${base + 150 + i * step}ms`, clipPath: running ? `inset(-4px ${100 - cursor}% -4px 0)` : undefined }}>
                              <i className="ar-rest" style={{ left: `${end}%` }} />
                              {parentOf[b.key] && <i className="ar-pre" style={{ width: `${pos(parentOf[b.key]!.year)}%` }} />}
                              {end > 0 && <i className="ar-solid" style={{ left: `${parentOf[b.key] ? pos(parentOf[b.key]!.year) : 0}%`, width: `${end - (parentOf[b.key] ? pos(parentOf[b.key]!.year) : 0)}%` }} />}
                              {[...new Set(owners[b.key] ?? [])].filter((y) => y >= Y0 && y <= Y1).map((y) => <i key={`o${y}`} className="ar-own" style={{ left: `${pos(y)}%` }} title={String(y)} />)}
                              {[...b.years].map(Number).filter((y) => y >= Y0 && y <= Y1).map((y) => <i key={y} className="ar-t" style={{ left: `${pos(y)}%` }} />)}
                              <i className={`ar-mark s-${st}`} style={{ left: `${end}%` }}>{st === 'ended' ? '✕' : st === 'gap' ? '?' : ''}</i>
                              {running && <i className="ar-now" style={{ left: `${cursor}%` }} />}
                            </span>
                            <span className="ar-result" style={{ opacity: shown ? 1 : 0.12 }}>{result}</span>
                          </button>
                          {selected === b.key && insp && (
                            <div className="ar-detail">
                              <p className="ar-text">{notice(b)}</p>
                              {onTerminal && <button className="ar-1998" onClick={() => onTerminal(`LINEAGE ${b.ref}`)}>{ko ? '1998의 방식으로 읽기' : 'Read it as 1998 would'} <span aria-hidden>▸</span></button>}
                              <ol className="ar-story">
                                {[...insp.events].sort((x, y) => x.date.localeCompare(y.date)).map((e) => (
                                  <li key={e.id}>
                                    <span className="num">{e.date.slice(0, 7)}</span> {L(e.title, lang)}
                                    {!e.verified && <em> · {ko ? '미확인' : 'unverified'}</em>}
                                    {e.publicEventId && <button className="ar-art" onClick={() => onFilm(e.publicEventId!)}>{ko ? '원문' : 'article'} ▸</button>}
                                  </li>
                                ))}
                              </ol>
                            </div>
                          )}
                        </article>
                      </Fragment>
                    );
                  })}
                </section>
              ))}
            </div>
          </main>
        </div>
        <p className="ar-foot">{ko ? '투자 자문이 아닌 기록입니다. 근거가 없는 줄은 긋지 않았습니다.' : 'A record of cited articles, not investment advice. We draw no line we cannot source.'}</p>
      </div>
    </div>
  );
}

const FAN_COLOR: Record<State, string> = { live: 'var(--sig)', last: 'var(--mute)', ended: 'var(--mute)', gap: 'var(--mute2)' };

/** Root dot at the left centre; a thick curve to each state heading, then a thin curve to each piece. */
function Fan({ geo, lead }: { geo: { h: number; groups: { st: State; y: number; rows: number[] }[] }; lead: number }) {
  if (!geo.groups.length || !geo.h) return null;
  const rootY = geo.h / 2, X0 = 12, X1 = 74, X2 = 118;
  let d = 0;
  return (
    <svg className="ar-fan" width={X2} height={geo.h} viewBox={`0 0 ${X2} ${geo.h}`} aria-hidden>
      {geo.groups.map((g) => (
        <g key={g.st} className={`s-${g.st}`}>
          <path pathLength={1} className="ar-p1" style={{ animationDelay: `${lead + 0.2 + d++ * 0.12}s`, stroke: FAN_COLOR[g.st] }} d={`M${X0},${rootY} C${X1 * 0.7},${rootY} ${X1 * 0.5},${g.y} ${X1},${g.y}`} />
          {g.rows.map((ry, i) => (
            <path key={i} pathLength={1} className="ar-p2" style={{ animationDelay: `${lead + 0.7 + d * 0.05 + i * 0.05}s`, stroke: FAN_COLOR[g.st] }} d={`M${X1},${g.y} C${(X1 + X2) / 2 + 8},${g.y} ${(X1 + X2) / 2 - 8},${ry} ${X2},${ry}`} />
          ))}
        </g>
      ))}
      <circle className="ar-root-dot" cx={X0} cy={rootY} r={6} />
    </svg>
  );
}

interface Geo { h: number; groups: { st: State; y: number; rows: number[] }[]; byKey: Record<string, number>; barL: number; barW: number }

/** A piece that split off a parent leaves the parent's bar at the split year and lands on its own row. */
function Forks({ geo, branches, year, focus }: { geo: Geo; branches: ReturnType<typeof buildBranches>; year: number; focus: string | null }) {
  if (!geo.barW) return null;
  const parents: { from: string; to: string; yr: number }[] = [];
  for (const c of PublicRepo.companiesIn('KR')) {
    const pid = c.affiliate?.parentId;
    if (!pid || !branches.some((b) => b.key === c.key)) continue;
    const sp = PublicRepo.findCompany(pid).match?.affiliate?.transitions.find((t) => t.type === 'split');
    if (focus && (pid === focus || c.key === focus)) parents.push({ from: pid, to: c.key, yr: sp ? Number(sp.date.slice(0, 4)) : 2000 });
  }
  return (
    <svg className="ar-forks" width="100%" height={geo.h} aria-hidden>
      {parents.map((p) => {
        const y1 = geo.byKey[p.from], y2 = geo.byKey[p.to];
        if (y1 === undefined || y2 === undefined) return null;
        const x = geo.barL + (pos(p.yr) / 100) * geo.barW;
        return <path key={p.to} className="ar-fork" style={{ opacity: year >= p.yr ? 1 : 0.1 }} d={`M${x},${y1} C${x + 22},${y1} ${x + 22},${y2} ${x},${y2}`} />;
      })}
    </svg>
  );
}
