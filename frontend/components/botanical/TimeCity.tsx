'use client';

import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import type { Lang } from '@/lib/types';
import { publisherIn } from '@/lib/archive/load';
import { PublicRepo } from '@/lib/archive/repo';
import { buildBotanicalModel, type BotanicalPathState } from '@/lib/botanical/model';
import { CITY, lotOutline, routePath, routePoint, searchCity, shortLabel } from '@/lib/botanical/city';
import { FIRST_YEAR, LAST_YEAR, cityTransitions, eventsPerYear, layoutTimeCity, motionVerb, pathAt } from '@/lib/botanical/timecity';
import { watchCards } from '@/lib/botanical/watch';
import { EVENT_KIND_LABEL, STATE_LABEL, eventKind } from './BotanicalCanvas';
import { Building } from './ArchiveCity';
import FloorRoom from './FloorRoom';
import { floorsOf, roomFor } from '@/lib/botanical/room';
import './archive-city.css';
import './time-city.css';
import './ink-tone.css';

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onExplore: () => void;
  onAsk: () => void;
  onTerminal?: (cmd: string) => void;
  initialCompanyKey?: string | null;
  onSelect?: (companyKey: string) => void;
  /** Back to the lineage world (VER 4). */
  onOpenWorld?: () => void;
}

const TRANSITION_LABEL: Record<string, { ko: string; en: string }> = {
  acquired: { ko: '인수', en: 'ACQUIRED' },
  'acquired-by-group': { ko: '그룹 편입', en: 'JOINED GROUP' },
  merged: { ko: '합병', en: 'MERGED' },
  'big-deal': { ko: '빅딜', en: 'BIG DEAL' },
  split: { ko: '분할', en: 'SPLIT' },
  renamed: { ko: '사명 변경', en: 'RENAMED' },
  liquidation: { ko: '청산', en: 'LIQUIDATED' },
  workout: { ko: '워크아웃', en: 'WORKOUT' },
  'workout-exit': { ko: '워크아웃 졸업', en: 'WORKOUT EXIT' },
  'creditor-control': { ko: '채권단 관리', en: 'CREDITOR CONTROL' },
  'creditor-support': { ko: '지원', en: 'SUPPORT' },
  divested: { ko: '매각', en: 'DIVESTED' },
  default: { ko: '부도', en: 'DEFAULT' },
  rehabilitation: { ko: '회생 절차', en: 'REHABILITATION' },
  bankruptcy: { ko: '파산', en: 'BANKRUPTCY' },
  delisted: { ko: '상장 폐지', en: 'DELISTED' },
  separated: { ko: '분리', en: 'SEPARATED' },
};

const FLOOR = { hw: 54, hh: 28, gap: 38, depth: 8 } as const;
/** Watch pacing: how long each year takes while time runs forward, and how long a chapter card stays. */
const WATCH_STEP_MS = 200;
const WATCH_HOLD_MS = 6000;
const WATCH_HOLD_REDUCED_MS = 8000;

interface WatchState { index: number; paused: boolean; done: boolean }
const rhomb = (x: number, y: number, hw: number, hh: number) => `M${x} ${y - hh}L${x + hw} ${y}L${x} ${y + hh}L${x - hw} ${y}Z`;

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduce(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduce;
}

export default function TimeCity({ lang, onFilm, onExplore, onAsk, onTerminal, initialCompanyKey, onSelect, onOpenWorld }: Props) {
  const ko = lang === 'ko';
  const stateLabel = (state: BotanicalPathState) => STATE_LABEL[state][ko ? 'ko' : 'en'];
  const model = useMemo(() => buildBotanicalModel(lang, PublicRepo), [lang]);
  const layout = useMemo(() => layoutTimeCity(model, PublicRepo, lang), [model, lang]);
  const transitions = useMemo(() => cityTransitions(model, PublicRepo, lang), [model, lang]);
  const perYear = useMemo(() => eventsPerYear(model), [model]);
  const known = (key?: string | null) => Boolean(key && model.paths.some((path) => path.key === key));
  const [selectedKey, setSelectedKey] = useState(known(initialCompanyKey) ? initialCompanyKey! : 'daewoo-shipbuilding');
  const [year, setYear] = useState<number>(FIRST_YEAR);
  const [playing, setPlaying] = useState(false);
  const [floorId, setFloorId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  /** The floor (event id) the visitor walked into, or null outside the building. */
  const [inside, setInside] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const cards = useMemo(() => watchCards(lang, PublicRepo), [lang]);
  const [watch, setWatch] = useState<WatchState | null>(null);

  useEffect(() => { if (known(initialCompanyKey)) setSelectedKey(initialCompanyKey!); }, [initialCompanyKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onSelect?.(selectedKey); }, [selectedKey, onSelect]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setYear((current) => {
      if (current >= LAST_YEAR) { setPlaying(false); return LAST_YEAR; }
      return current + 1;
    }), reduce ? 900 : 520);
    return () => window.clearInterval(timer);
  }, [playing, reduce]);

  /** Watch: run time forward to the chapter's year, hold the card, then go on to the next chapter. */
  useEffect(() => {
    if (!watch || watch.paused) return;
    const card = cards[watch.index];
    if (!card) return;
    if (year !== card.year) {
      if (reduce) { setYear(card.year); return; }
      const timer = window.setTimeout(() => setYear((current) => current + Math.sign(card.year - current)), WATCH_STEP_MS);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setWatch((w) => {
      if (!w) return w;
      return w.index >= cards.length - 1 ? { ...w, paused: true, done: true } : { ...w, index: w.index + 1 };
    }), reduce ? WATCH_HOLD_REDUCED_MS : WATCH_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [watch, year, reduce, cards]);

  /** The chapter's building comes into the side panel, at the floor that is this event. */
  const watchIndex = watch?.index ?? -1;
  useEffect(() => {
    const card = cards[watchIndex];
    if (!card) return;
    const key = card.companyIds.find((id) => model.paths.some((path) => path.key === id && path.eventIds.includes(card.eventId)));
    if (key) { setSelectedKey(key); setFloorId(card.eventId); }
  }, [watchIndex, cards, model]);

  const startWatch = () => { setPlaying(false); setInside(null); setQuery(''); setYear(cards[0]?.year ?? FIRST_YEAR); setWatch({ index: 0, paused: false, done: false }); };
  const gotoChapter = (index: number) => {
    const i = Math.max(0, Math.min(cards.length - 1, index));
    setYear(cards[i]!.year);
    setWatch({ index: i, paused: false, done: false });
  };
  const stopWatch = () => setWatch(null);
  const watching = watch !== null;
  useEffect(() => {
    if (!watching) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      const typing = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (typing) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setWatch(null); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); setWatch((w) => { if (!w) return w; const i = Math.min(cards.length - 1, w.index + 1); setYear(cards[i]!.year); return { index: i, paused: false, done: false }; }); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); event.stopPropagation(); setWatch((w) => { if (!w) return w; const i = Math.max(0, w.index - 1); setYear(cards[i]!.year); return { index: i, paused: false, done: false }; }); }
      else if (event.key === ' ' && target?.tagName !== 'BUTTON') { event.preventDefault(); event.stopPropagation(); setWatch((w) => (w ? { ...w, paused: !w.paused } : w)); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [watching, cards]);

  const now = year === LAST_YEAR;
  const { city } = layout;
  const campusLot = new Map(city.lots.map((lot) => [lot.key, lot]));
  const posOf = (key: string) => (now ? layout.districtLot.get(key)! : campusLot.get(key)!);
  const district = new Map(layout.districts.map((item) => [item.key, item]));
  const selected = model.paths.find((path) => path.key === selectedKey) ?? model.paths[0]!;
  const selectedIndex = model.paths.indexOf(selected);
  const events = selected.eventIds.map((id) => PublicRepo.publicEvent(id)).filter((event) => event !== null).sort((a, b) => a.date.localeCompare(b.date));
  const floor = events.find((event) => event.id === floorId) ?? events.at(-1) ?? null;
  const pathKeys = new Set(model.paths.map((path) => path.key));
  const sharedKeys = floor ? floor.company_ids.filter((id) => pathKeys.has(id) && id !== selected.key) : [];
  const log = transitions.filter((t) => t.year === year);
  const matches = useMemo(() => searchCity(model, PublicRepo, query).slice(0, 6), [model, query]);
  const nameOf = (key: string) => model.paths.find((path) => path.key === key)?.from ?? key;
  const order = [...model.paths].sort((a, b) => { const p = posOf(a.key), q = posOf(b.key); return p.depth - q.depth || p.x - q.x; });
  const maxPerYear = Math.max(1, ...perYear.values());
  const selectedDistrict = district.get(selected.key);

  const choose = (key: string, eventId: string | null = null) => { setSelectedKey(key); setFloorId(eventId); setQuery(''); };
  const step = (delta: number) => choose(model.paths[(selectedIndex + delta + model.paths.length) % model.paths.length]!.key);
  const onStageKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); step(1); }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); step(-1); }
    if (event.key === '[') setYear((y) => Math.max(FIRST_YEAR, y - 1));
    if (event.key === ']') setYear((y) => Math.min(LAST_YEAR, y + 1));
  };
  const play = () => {
    setWatch(null);
    if (playing) return setPlaying(false);
    if (year >= LAST_YEAR) setYear(FIRST_YEAR);
    setPlaying(true);
  };
  const { top, right, bottom, left } = city.plate;
  const earth = CITY.plateDepth + 120;
  const selPos = posOf(selected.key);
  const routeEvents = events.filter((event) => Number(event.date.slice(0, 4)) <= year);

  return (
    <div className={`archive-city time-city tone-ink ${now ? 'is-now' : ''}`}>
      <header className="ac-head">
        <div>
          <div className="ac-kicker">{onOpenWorld ? <button type="button" className="ac-crumb" onClick={onOpenWorld}>{ko ? '← 세계' : '← World'}</button> : (ko ? '세계' : 'World')} › {ko ? '타임머신 도시' : 'Time machine city'} · {FIRST_YEAR} → {LAST_YEAR}</div>
          <h1>{ko ? '사라진 그룹을 되살려, 조각이 간 곳까지 따라간다.' : 'Bring the vanished group back, then follow its pieces.'}</h1>
          <p>{ko ? '연도를 돌리면 그해 기록이 건물에 일어나고, 2026에 닿으면 건물이 지금 속한 그룹의 구역으로 옮겨 갑니다. 건물을 열면 층마다 기사가 있습니다.' : 'Turn the year and each recorded change happens to its building; at 2026 every building moves to the group it belongs to now. Open a building to find one article per floor.'}</p>
        </div>
        <div className="ac-search" role="search">
          <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && matches[0]) { event.preventDefault(); choose(matches[0].key); } if (event.key === 'Escape') setQuery(''); }} placeholder={ko ? '회사명 · 옛 이름 · #번호' : 'Company, former name or #number'} aria-label={ko ? '회사 검색' : 'Search companies'} />
          {query.trim() && <ul className="ac-matches">
            {matches.length === 0 && <li className="empty">{ko ? '아카이브에 없는 이름입니다.' : 'No company by that name in the archive.'}</li>}
            {matches.map((path) => <li key={path.key}><button onClick={() => choose(path.key)}><b>{path.ref}</b>{path.to || path.from}<small>{path.from}</small></button></li>)}
          </ul>}
        </div>
      </header>

      <div className="ac-stats" aria-label={ko ? '아카이브 합계' : 'Archive totals'}>
        <span><b>{model.paths.length}</b>{ko ? '경로' : 'paths'}</span>
        <span><b>{model.events.length}</b>{ko ? '공개 사건' : 'public events'}</span>
        <span><b>{model.sourceCount}</b>{ko ? '출처 기록' : 'source records'}</span>
        {(['live', 'last', 'ended', 'gap'] as const).map((state) => <span key={state} className={`s-${state}`}><b>{model.counts[state]}</b>{stateLabel(state)}</span>)}
      </div>

      {inside && (() => {
        const room = roomFor(selected.key, inside, selected.eventIds, model.paths.map((p) => p.key), PublicRepo);
        if (!room) return null;
        const company = selected.to || selected.from;
        const group = district.get(selected.key)?.group ?? null;
        const exit = () => setInside(null);
        const crumbs = [
          ...(onOpenWorld ? [{ label: ko ? '세계' : 'World', onClick: onOpenWorld }] : []),
          { label: group ?? (ko ? '기록이 끝난 자리' : 'Where the record ends'), onClick: exit },
          { label: company, onClick: exit },
          { label: ko ? `${room.floor}층 · ${room.event.date}` : `Floor ${room.floor} · ${room.event.date}` },
        ];
        return <FloorRoom
          lang={lang}
          room={room}
          floors={floorsOf(selected.key, selected.eventIds, PublicRepo).map((e) => ({ id: e.id, date: e.date }))}
          company={company}
          crumbs={crumbs}
          nameOf={(key) => { const p = model.paths.find((x) => x.key === key); return p ? (p.to || p.from) : key; }}
          onFloor={(id) => { setInside(id); setFloorId(id); }}
          onDoor={(key) => { choose(key, inside); }}
          onExit={exit}
          onFilm={onFilm}
        />;
      })()}

      <div className="ac-body" hidden={inside !== null && roomFor(selected.key, inside, selected.eventIds, model.paths.map((p) => p.key), PublicRepo) !== null}>
        <div className="tc-left">
          <section className="tc-dial" aria-label={ko ? '연도 다이얼' : 'Year dial'}>
            <button className="tc-play" onClick={play} aria-label={playing ? (ko ? '멈춤' : 'Pause') : (ko ? '1998부터 2026까지 재생' : 'Play 1998 to 2026')}>{playing ? '❚❚' : '▶'}</button>
            <div className="tc-year"><span>{ko ? '연도' : 'Year'}</span><b className="num">{year}</b><small>{ko ? `그해 기록된 전환 ${log.length}건 · 사건 ${perYear.get(year) ?? 0}건` : `${log.length} transitions · ${perYear.get(year) ?? 0} events this year`}</small></div>
            <div className="tc-track">
              <div className="tc-bars">
                {[...perYear.entries()].map(([y, n]) => <button key={y} className={y === year ? 'on' : ''} style={{ height: `${Math.max(3, (n / maxPerYear) * 100)}%` }} onClick={() => { setWatch(null); setPlaying(false); setYear(y); }} aria-label={ko ? `${y}년 · 사건 ${n}건` : `${y} · ${n} events`} title={`${y} · ${n}`} />)}
              </div>
              <input type="range" min={FIRST_YEAR} max={LAST_YEAR} value={year} onChange={(event) => { setWatch(null); setPlaying(false); setYear(Number(event.target.value)); }} aria-label={ko ? '연도' : 'Year'} />
              <div className="tc-ticks"><span>{FIRST_YEAR}</span><span>2005</span><span>2015</span><span>{LAST_YEAR} · {ko ? '지금의 구역' : 'today'}</span></div>
            </div>
          </section>

          <div className="tc-bannerrow">
            <div className="tc-banner">{now ? (ko ? '2026 · 건물이 지금 속한 그룹의 구역으로 옮겨 왔습니다' : '2026 · each building now stands with the group it belongs to') : `DAEWOO GROUP · ${year}`}</div>
            {!watching && <button type="button" className="tc-watch" onClick={startWatch}>▶ {ko ? '이야기 보기' : 'Watch the story'}</button>}
          </div>
          {watch && (() => {
            const card = cards[watch.index]!;
            const kind = EVENT_KIND_LABEL[eventKind(card.type)][ko ? 'ko' : 'en'];
            return <section className="tc-watchcard" aria-live="polite" aria-label={ko ? '이야기 보기' : 'Watching the story'}>
              <div className="tc-wc-text">
              <div className="tc-wc-top"><span>{watch.index + 1} / {cards.length}</span><span>{card.date}</span><span>{kind}</span></div>
              <h2 className="tc-wc-title">{card.title}</h2>
              {card.source && <p className="tc-wc-src">{card.retrospective && <b>{ko ? '회고 기사' : 'Later article'}</b>}{card.source.publisher} · {card.source.publishedAt} · {card.source.title}</p>}
              </div>
              <div className="tc-wc-side">
              <div className="tc-wc-ctl">
                <button type="button" onClick={() => setWatch({ ...watch, paused: !watch.paused })}>{watch.paused ? (ko ? '▶ 이어서' : '▶ Resume') : (ko ? '❚❚ 멈춤' : '❚❚ Pause')}</button>
                <button type="button" disabled={watch.index === 0} onClick={() => gotoChapter(watch.index - 1)}>← {ko ? '이전' : 'Previous'}</button>
                <button type="button" disabled={watch.index === cards.length - 1} onClick={() => gotoChapter(watch.index + 1)}>{ko ? '다음' : 'Next'} →</button>
                <button type="button" onClick={() => onFilm(card.eventId, 0)}>{ko ? '원문 열기' : 'Open the article'} ▸</button>
                <button type="button" onClick={stopWatch}>{ko ? '나가기 (Esc)' : 'Exit (Esc)'}</button>
              </div>
              <ol className="tc-wc-dots">{cards.map((c, i) => <li key={c.eventId}><button type="button" className={i === watch.index ? 'on' : ''} aria-label={`${i + 1}. ${c.date} ${c.title}`} aria-current={i === watch.index ? 'step' : undefined} onClick={() => gotoChapter(i)} /></li>)}</ol>
              </div>
              {watch.done && <p className="tc-wc-end">{ko ? '여기까지입니다. 다시 보거나 건물을 눌러 둘러보세요.' : 'That is the end. Watch again, or click a building to explore.'} <button type="button" onClick={startWatch}>{ko ? '다시 보기' : 'Watch again'}</button></p>}
            </section>;
          })()}
          <div className="ac-stage" tabIndex={0} onKeyDown={onStageKey} aria-label={ko ? `아카이브 도시 ${year}년. 화살표 키로 건물, [ ] 키로 연도를 바꿉니다.` : `Archive city, ${year}. Arrow keys change the building, [ and ] change the year.`}>
            <svg viewBox={`0 0 ${CITY.width} ${CITY.height}`} role="img" aria-label={now ? (ko ? '2026년, 지금 속한 그룹별로 놓인 건물들' : '2026: buildings standing by the group they belong to now') : (ko ? `${year}년의 대우 캠퍼스` : `The Daewoo campus in ${year}`)}>
              <g className="ac-earth" aria-hidden>
                <path d={`M${left[0]} ${left[1]}L${bottom[0]} ${bottom[1]}V${bottom[1] + earth}L${left[0]} ${left[1] + earth}Z`} className="side-left" />
                <path d={`M${bottom[0]} ${bottom[1]}L${right[0]} ${right[1]}V${right[1] + earth}L${bottom[0]} ${bottom[1] + earth}Z`} className="side-right" />
                {!now && <path d={`M${top[0]} ${top[1]}L${right[0]} ${right[1]}L${bottom[0]} ${bottom[1]}L${left[0]} ${left[1]}Z`} className="plate" />}
                {now && city.lots.map((lot) => <g key={lot.key} className="tc-district">
                  <path d={`M${lot.x - CITY.hw * .92} ${lot.y}L${lot.x} ${lot.y + CITY.hh * .92}V${lot.y + CITY.hh * .92 + 8}L${lot.x - CITY.hw * .92} ${lot.y + 8}Z`} className="side-left" />
                  <path d={`M${lot.x} ${lot.y + CITY.hh * .92}L${lot.x + CITY.hw * .92} ${lot.y}V${lot.y + 8}L${lot.x} ${lot.y + CITY.hh * .92 + 8}Z`} className="side-right" />
                  <path d={rhomb(lot.x, lot.y, CITY.hw * .92, CITY.hh * .92)} className="plate" />
                </g>)}
              </g>

              <g className="ac-lots" aria-hidden>
                {city.lots.map((lot) => <path key={lot.key} d={lotOutline(lot.x, lot.y)} className="lot" />)}
              </g>

              <g className="ac-routes" aria-hidden>
                <path d={routePath(city.root, selPos)} className="route-halo" />
                <path d={routePath(city.root, selPos)} className="route is-selected" />
                {routeEvents.map((event, index) => {
                  const p = routePoint(city.root, selPos, event.date);
                  const dx = routeEvents.slice(0, index).filter((other) => other.date.slice(0, 4) === event.date.slice(0, 4)).length * 9;
                  return <circle key={event.id} cx={p.x + dx} cy={p.y} r="4.5" className={`route-event ${floor?.id === event.id ? 'last' : ''}`} />;
                })}
                <circle cx={city.root.x} cy={city.root.y} r="15" className="root" />
                <circle cx={city.root.x} cy={city.root.y} r="3" className="root-core" />
                <text x={city.root.x + 24} y={city.root.y + 4} className="root-label">DAEWOO GROUP · 1998</text>
              </g>

              <g className="tc-buildings">
                {order.map((path) => {
                  const campus = campusLot.get(path.key)!;
                  const target = posOf(path.key);
                  const at = pathAt(path, transitions, year);
                  const verb = at.changed ? motionVerb(at.types) : null;
                  const on = path.key === selected.key;
                  const shared = sharedKeys.includes(path.key);
                  const name = now ? (path.to || path.from) : path.from;
                  return <g key={path.key} className={`tc-mover ${on ? 'is-selected' : ''}`} style={{ transform: `translate(${target.x - campus.x}px, ${target.y - campus.y}px)` }}>
                    <g className={`ac-lot-group p-${at.phase} ${on ? 'is-selected' : ''}`} role="button" tabIndex={-1} aria-label={`${name} · ${stateLabel(path.state)}`} aria-pressed={on} onClick={() => choose(path.key)}>
                      <title>{path.from}{path.to ? ` → ${path.to}` : ''}{at.owner ? ` · ${at.owner}` : ''} · {year}</title>
                      <path d={lotOutline(campus.x, campus.y)} className="tc-hit" />
                      {on && <path d={lotOutline(campus.x, campus.y, 1.02)} className="lot-ring" />}
                      {shared && <path d={lotOutline(campus.x, campus.y, .96)} className="tc-shared-ring" />}
                      {at.managed && !now && <path d={lotOutline(campus.x, campus.y, .94)} className="tc-managed" />}
                      {at.changed && !now && !verb && <ellipse cx={campus.x} cy={campus.y + 4} rx={CITY.hw * .7} ry={CITY.hh * .7} className="tc-pulse" />}
                      {verb && !now && !reduce && <g key={`${verb}-${year}`} className={`mv mv-${verb}`} aria-hidden>
                        {verb === 'acquired' && <ellipse cx={campus.x} cy={campus.y + 4} rx={CITY.hw * .8} ry={CITY.hh * .8} className="mv-ring" />}
                        {(verb === 'split' || verb === 'ended') && <g className="mv-ghost"><Building lot={campus} state="live" selected={false} /></g>}
                      </g>}
                      {(at.phase === 'standing' || at.phase === 'owned' || at.phase === 'last') && <Building lot={campus} state={at.phase === 'last' ? 'last' : 'live'} selected={on} />}
                      {at.phase === 'owned' && !now && <rect x={campus.x - 20} y={campus.y - CITY.buildingHeight - 40} width="40" height="5" className="tc-owner-band" />}
                      {at.phase === 'ended' && <path d={`M${campus.x - 9} ${campus.y - 6}L${campus.x + 9} ${campus.y + 6}M${campus.x + 9} ${campus.y - 6}L${campus.x - 9} ${campus.y + 6}`} className="mark-ended" />}
                      {at.phase === 'gap' && <path d={lotOutline(campus.x, campus.y, .5)} className="tc-gap" />}
                    </g>
                  </g>;
                })}
              </g>

              {sharedKeys.length > 0 && <g className="tc-links" aria-hidden>
                {sharedKeys.map((key) => {
                  const a = selPos, b = posOf(key);
                  const lift = 150;
                  return <path key={key} d={`M${a.x} ${a.y - 90}C${a.x} ${a.y - lift - 40} ${b.x} ${b.y - lift - 40} ${b.x} ${b.y - 80}`} />;
                })}
              </g>}

              <path d={routePath(city.root, selPos)} className="ac-route-through" aria-hidden />

              <g className="ac-labels" aria-hidden>
                {model.paths.map((path) => {
                  const lot = posOf(path.key);
                  const on = path.key === selected.key;
                  const group = district.get(path.key)?.group;
                  const text = now ? (group ?? path.from) : path.from;
                  return <text key={path.key} x={lot.x} y={lot.y + CITY.labelOffset} textAnchor="middle" className={`lot-label ${on ? 'is-selected' : ''} ${now && group ? 'group' : ''}`} onClick={() => choose(path.key)}><title>{text}</title>{shortLabel(text)}</text>;
                })}
              </g>
            </svg>
          </div>

          <section className="tc-log" aria-live="polite">
            <header>ATLAS-BBS  LINEAGE LOG {year}</header>
            {log.length === 0 && <p>{ko ? '이 해에 기록된 전환이 없습니다.' : 'No transition is recorded for this year.'}</p>}
            <ol>{log.map((t) => <li key={t.id}><button onClick={() => choose(t.key, t.eventId && PublicRepo.publicEvent(t.eventId) ? t.eventId : null)}>
              <span>{t.date.padEnd(10, ' ')} {TRANSITION_LABEL[t.type]?.[ko ? 'ko' : 'en'] ?? t.type}</span>
              <b>{nameOf(t.key)}{t.to ? ` → ${t.to}` : ''}</b>
            </button></li>)}</ol>
            <footer>C:\ATLAS&gt; LINEAGE {selected.ref}<i>▮</i></footer>
          </section>
        </div>

        <aside className="ac-drawer tc-cutaway" aria-live="polite">
          <div className="ac-drawer-kicker">{ko ? '선택 경로' : 'Selected path'} · {String(selectedIndex + 1).padStart(2, '0')} / {model.paths.length}</div>
          <h2>{selected.to || selected.from}</h2>
          <div className="ac-drawer-sub">{selected.from}{selected.to ? ` → ${selected.to}` : ''}</div>
          <div className="ac-drawer-meta"><span className={`s-${selected.state}`}>{stateLabel(selected.state)} · {selected.asOf ?? selected.recordThrough}</span><span>{events.length} {ko ? '층 = 기록된 사건' : 'floors = recorded events'}</span></div>
          {selectedDistrict?.group && selectedDistrict.atlasUrl && <a className="tc-atlas" href={selectedDistrict.atlasUrl} target="_blank" rel="noopener noreferrer">{ko ? `ATLAS에서 ${selectedDistrict.group} 보기` : `See ${selectedDistrict.group} on ATLAS`} ↗</a>}

          <svg className="tc-floors" viewBox={`0 0 360 ${events.length * FLOOR.gap + 70}`} role="list" aria-label={ko ? '사건의 층' : 'Floors of events'}>
            {events.map((event, index) => {
              const y = events.length * FLOOR.gap + 20 - index * FLOOR.gap;
              const on = floor?.id === event.id;
              const x = 66 + (on ? 14 : 0);
              const kind = EVENT_KIND_LABEL[eventKind(event.type)][ko ? 'ko' : 'en'];
              const title = ko ? event.title.ko : (event.title.en ?? event.title.ko);
              return <g key={event.id} role="listitem" tabIndex={0} className={`tc-floor ${on ? 'is-on' : ''}`} onClick={() => setFloorId(event.id)} onKeyDown={(keyEvent) => { if (keyEvent.key === 'Enter' || keyEvent.key === ' ') { keyEvent.preventDefault(); setFloorId(event.id); } }} aria-label={`${event.date} · ${kind} · ${title}`}>
                <rect x="0" y={y - FLOOR.gap / 2} width="360" height={FLOOR.gap} className="hit" />
                <path d={`M${x - FLOOR.hw} ${y}L${x} ${y + FLOOR.hh}V${y + FLOOR.hh + FLOOR.depth}L${x - FLOOR.hw} ${y + FLOOR.depth}Z`} className="side-l" />
                <path d={`M${x} ${y + FLOOR.hh}L${x + FLOOR.hw} ${y}V${y + FLOOR.depth}L${x} ${y + FLOOR.hh + FLOOR.depth}Z`} className="side-r" />
                <path d={rhomb(x, y, FLOOR.hw, FLOOR.hh)} className="slab" />
                <text x={146} y={y - 2} className="f-date">{event.date} · {kind}</text>
                <title>{`${event.date} · ${title}`}</title>
                <text x={146} y={y + 12} className="f-title">{shortLabel(title, 28)}</text>
              </g>;
            })}
          </svg>

          {floor && <button type="button" className="tc-enter" onClick={() => setInside(floor.id)}>{ko ? `${events.indexOf(floor) + 1}층 안으로 들어가기 →` : `Walk into floor ${events.indexOf(floor) + 1} →`}</button>}
          {floor && <section className="tc-film">
            <div className="tc-film-kicker">{ko ? '원문' : 'Source'} · {floor.date} · {EVENT_KIND_LABEL[eventKind(floor.type)][ko ? 'ko' : 'en']}</div>
            <h3>{ko ? floor.title.ko : (floor.title.en ?? floor.title.ko)}</h3>
            <ol>{floor.sources.slice(0, 3).map((ref, index) => {
              const source = PublicRepo.source(ref.doc_id);
              return <li key={`${ref.doc_id}-${index}`}>
                <small>{source ? `${publisherIn(source.publisher, lang)} · ${source.published_at}` : ref.doc_id}</small>
                {source && <b>{source.title}</b>}
                {ref.quote && <blockquote>{ref.quote}<span>{[...ref.quote].length}{ko ? '자 · 원문 그대로' : ' characters · verbatim'}</span></blockquote>}
                <button onClick={() => onFilm(floor.id, index)}>{ko ? '원문 열기' : 'Open the article'} ▸</button>
              </li>;
            })}</ol>
            {sharedKeys.length > 0 && <div className="tc-shared">
              <span>{ko ? '같은 기록에 함께 나온 회사' : 'Also in this record'}</span>
              {sharedKeys.map((key) => <button key={key} onClick={() => choose(key, floor.id)}>{nameOf(key)} →</button>)}
            </div>}
          </section>}

          <div className="ac-actions">
            {onTerminal && <button onClick={() => onTerminal(`LINEAGE ${selected.ref}`)}>{ko ? '1998 방식으로 읽기' : 'Read it as 1998'} ▸</button>}
            <button onClick={onExplore}>{ko ? '그래프와 전체 출처' : 'Graph and all sources'} →</button>
            <button onClick={onAsk}>{ko ? '아카이브에 묻기' : 'Ask the archive'} ✦</button>
          </div>
        </aside>
      </div>

      <footer className="ac-foot">
        <span>{ko ? '건물의 모양·크기·위치는 탐색용 표식이며 기업 규모나 순위를 뜻하지 않습니다. 층 수는 기록된 사건 수입니다. 건물은 아카이브에 기록된 전환만 따라 바뀝니다.' : 'Building shape, size and position are for navigation, not company size or rank. Floors count recorded events. A building changes only with a recorded transition.'}</span>
        <span>{ko ? `사건 ${model.events.length}건 · 출처 ${model.sourceCount}건 · ${model.lastVerified} 기준` : `${model.events.length} events · ${model.sourceCount} sources · as of ${model.lastVerified}`}</span>
      </footer>
    </div>
  );
}
