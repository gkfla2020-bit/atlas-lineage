'use client';

import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import type { Lang } from '@/lib/types';
import { publisherIn } from '@/lib/archive/load';
import { PublicRepo } from '@/lib/archive/repo';
import { buildBotanicalModel, type BotanicalPathState } from '@/lib/botanical/model';
import { CITY, blockFaces, faceStrip, layoutCity, lotOutline, routePath, routePoint, searchCity, type BuildingStyle, type CityLot, type Motif } from '@/lib/botanical/city';
import { STATE_LABEL } from './BotanicalCanvas';
import './archive-city.css';

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onExplore: () => void;
  onAsk: () => void;
  onTerminal?: (cmd: string) => void;
  initialCompanyKey?: string | null;
  onSelect?: (companyKey: string) => void;
}

const BW = CITY.buildingHalfWidth;
const H = CITY.buildingHeight;

/** Line drawings per industry word. Decorative: aria-hidden, captioned as an illustration. */
const MOTIFS: Record<Motif, string[]> = {
  ship: ['M10 112 C70 122 170 122 240 106 L258 96 L222 130 C160 144 70 144 22 130 Z', 'M26 128 C90 136 170 134 230 120', 'M70 106 V62 H150 V106', 'M84 62 V44 H136 V62', 'M98 44 V26 M122 44 V26', 'M190 104 V20 H197 V104', 'M193 20 L252 50 M193 34 L240 56', 'M246 50 V92'],
  construction: ['M40 140 V30 H48 V140', 'M44 30 L200 30 M44 44 L150 30', 'M44 30 L20 46 H44', 'M190 30 V64', 'M182 64 H198 V74 H182 Z', 'M110 140 V70 H230 V140', 'M110 94 H230 M110 118 H230 M150 70 V140 M190 70 V140'],
  machinery: ['M30 122 H170 C182 122 182 140 170 140 H30 C18 140 18 122 30 122 Z', 'M44 122 V96 H118 V122', 'M70 96 V76 H110 V96', 'M118 104 L182 60 L226 84', 'M226 84 L240 110 L214 116 Z', 'M40 131 H160'],
  aero: ['M20 86 C80 80 170 78 236 82 C252 83 252 91 236 92 C170 96 80 94 20 88 Z', 'M110 82 L84 34 H104 L150 82', 'M110 92 L88 136 H108 L150 92', 'M206 82 L222 58 H234 L230 82', 'M60 84 H200'],
  auto: ['M24 116 C30 92 60 86 92 84 L124 62 C140 52 196 52 214 64 L238 86 C250 90 252 116 244 118 Z', 'M106 84 L130 66 H180 L198 84 Z', 'M66 118 A18 18 0 1 0 102 118 M184 118 A18 18 0 1 0 220 118', 'M24 104 H250'],
  electronics: ['M40 30 H220 V112 H40 Z', 'M56 46 H204 V96 H56 Z', 'M110 112 L100 136 H160 L150 112', 'M74 66 H120 M74 78 H150 M164 66 H186'],
  finance: ['M30 56 L130 18 L230 56 Z', 'M40 56 H220 V66 H40 Z', 'M56 66 V124 M88 66 V124 M120 66 V124 M152 66 V124 M184 66 V124 M212 66 V124', 'M30 124 H230 V136 H30 Z'],
  trade: ['M20 136 H170 V108 H20 Z', 'M40 108 V80 H150 V108', 'M20 122 H170 M64 108 V136 M108 108 V136', 'M204 64 A42 42 0 1 0 204.1 64', 'M162 106 H246 M204 64 C186 84 186 128 204 148 M204 64 C222 84 222 128 204 148'],
  industry: ['M20 140 V80 L60 60 V80 L100 60 V80 L140 60 V80 L180 60 V140 Z', 'M200 140 V30 H216 V140', 'M40 100 H160 M40 118 H160'],
};

function facade(style: BuildingStyle, x: number, y: number): string[] {
  const strips: string[] = [];
  const both = (u0: number, u1: number, z0: number, z1: number) => {
    strips.push(faceStrip('left', x, y, BW, u0, u1, z0, z1), faceStrip('right', x, y, BW, u0, u1, z0, z1));
  };
  if (style === 'bands') for (let k = 0; k < 3; k++) both(0.12, 0.88, 10 + k * 15, 17 + k * 15);
  if (style === 'grid') for (let k = 0; k < 3; k++) { both(0.14, 0.44, 10 + k * 15, 18 + k * 15); both(0.56, 0.86, 10 + k * 15, 18 + k * 15); }
  if (style === 'crown') for (let k = 0; k < 3; k++) both(0.16, 0.84, 10 + k * 15, 17 + k * 15);
  if (style === 'mullion') for (let k = 0; k < 4; k++) both(0.1 + k * 0.21, 0.19 + k * 0.21, 8, H - 8);
  return strips;
}

export function Building({ lot, state, selected }: { lot: CityLot; state: BotanicalPathState; selected: boolean }) {
  const faces = blockFaces(lot.x, lot.y, BW, H);
  const cap = lot.style === 'crown' ? blockFaces(lot.x, lot.y, 13, 11, H) : null;
  const top = lot.y - H - BW * (CITY.hh / CITY.hw);
  return <g className={`ac-building s-${state} ${selected ? 'is-selected' : ''}`}>
    <path d={faces.left} className="face-left" />
    <path d={faces.right} className="face-right" />
    <path d={faces.top} className="face-top" />
    {facade(lot.style, lot.x, lot.y).map((d, i) => <path key={i} d={d} className="window" />)}
    {cap && <><path d={cap.left} className="face-left" /><path d={cap.right} className="face-right" /><path d={cap.top} className="face-top" /><line x1={lot.x} y1={top - 11} x2={lot.x} y2={top - 30} className="mast" /></>}
    {state === 'live' ? <circle cx={lot.x} cy={top - (cap ? 38 : 12)} r="4" className="status live" /> : <circle cx={lot.x} cy={top - (cap ? 38 : 12)} r="4.5" className="status last" />}
  </g>;
}

export default function ArchiveCity({ lang, onFilm, onExplore, onAsk, onTerminal, initialCompanyKey, onSelect }: Props) {
  const ko = lang === 'ko';
  const stateLabel = (state: BotanicalPathState) => STATE_LABEL[state][ko ? 'ko' : 'en'];
  const model = useMemo(() => buildBotanicalModel(lang, PublicRepo), [lang]);
  const city = useMemo(() => layoutCity(model, PublicRepo), [model]);
  const known = (key?: string | null) => Boolean(key && model.paths.some((path) => path.key === key));
  const [selectedKey, setSelectedKey] = useState(known(initialCompanyKey) ? initialCompanyKey! : 'daewoo-shipbuilding');
  const [query, setQuery] = useState('');

  useEffect(() => { if (known(initialCompanyKey)) setSelectedKey(initialCompanyKey!); }, [initialCompanyKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onSelect?.(selectedKey); }, [selectedKey, onSelect]);

  const selected = model.paths.find((path) => path.key === selectedKey) ?? model.paths[0]!;
  const selectedIndex = model.paths.indexOf(selected);
  const selectedLot = city.lots.find((lot) => lot.key === selected.key)!;
  const events = selected.eventIds.map((id) => PublicRepo.publicEvent(id)).filter((event) => event !== null).sort((a, b) => a.date.localeCompare(b.date));
  const matches = useMemo(() => searchCity(model, PublicRepo, query).slice(0, 6), [model, query]);
  const lotsInOrder = [...city.lots].sort((a, b) => a.depth - b.depth || a.x - b.x);
  const pathByKey = new Map(model.paths.map((path) => [path.key, path]));
  const motif = selectedLot.motif;

  const choose = (key: string) => { setSelectedKey(key); setQuery(''); };
  const step = (delta: number) => setSelectedKey(model.paths[(selectedIndex + delta + model.paths.length) % model.paths.length]!.key);
  const onStageKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); step(1); }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); step(-1); }
  };
  const { top, right, bottom, left } = city.plate;
  const earth = CITY.plateDepth + 120;
  const strata: [number, string][] = [[0, '2026 · NOW'], [CITY.plateDepth + 20, '2015'], [CITY.plateDepth + 58, '2000 · BREAKUP'], [CITY.plateDepth + 96, '1998 · ONE GROUP']];

  return (
    <div className="archive-city">
      <header className="ac-head">
        <div>
          <div className="ac-kicker">ATLAS LINEAGE · ARCHIVE CITY · 2026</div>
          <h1>{ko ? '현재의 도시 아래, 사라진 그룹의 시간이 흐른다.' : 'Beneath today’s city runs the time of a vanished group.'}</h1>
          <p>{ko ? '건물을 누르거나 이름을 검색하면 그 회사로 이어진 사건과 기사가 펼쳐집니다.' : 'Pick a building or search a name to unfold the events and articles that lead to it.'}</p>
        </div>
        <div className="ac-search" role="search">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && matches[0]) { event.preventDefault(); choose(matches[0].key); }
              if (event.key === 'Escape') setQuery('');
            }}
            placeholder={ko ? '회사명 · 옛 이름 · #번호' : 'Company, former name or #number'}
            aria-label={ko ? '회사 검색' : 'Search companies'}
          />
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

      <div className="ac-body">
        <div className="ac-stage" tabIndex={0} onKeyDown={onStageKey} aria-label={ko ? '아카이브 도시. 화살표 키로 건물을 바꿉니다.' : 'Archive city. Arrow keys change the building.'}>
          <svg viewBox={`0 0 ${CITY.width} ${CITY.height}`} role="img" aria-label={ko ? '2026년의 회사들을 건물로 놓고 그 아래에 1998년부터의 계보를 그린 도시' : 'A city of 2026 companies with the lineage since 1998 drawn beneath it'}>
            <g className="ac-illustration" aria-hidden>
              <g transform="translate(760 40)">{MOTIFS[motif].map((d, i) => <path key={`${motif}-${i}`} d={d} />)}</g>
              <text x="760" y="214">{ko ? '일러스트 · 실제 시설이 아님' : 'Illustration · not an actual site'}</text>
            </g>

            <g className="ac-earth" aria-hidden>
              <path d={`M${left[0]} ${left[1]}L${bottom[0]} ${bottom[1]}V${bottom[1] + earth}L${left[0]} ${left[1] + earth}Z`} className="side-left" />
              <path d={`M${bottom[0]} ${bottom[1]}L${right[0]} ${right[1]}V${right[1] + earth}L${bottom[0]} ${bottom[1] + earth}Z`} className="side-right" />
              {strata.map(([depth, label]) => <g key={label}>
                {depth > 0 && <path d={`M${left[0]} ${left[1] + depth}L${bottom[0]} ${bottom[1] + depth}L${right[0]} ${right[1] + depth}`} className="stratum" />}
                <text x={left[0] - 10} y={left[1] + depth + 4} textAnchor="end">{label}</text>
              </g>)}
              <path d={`M${top[0]} ${top[1]}L${right[0]} ${right[1]}L${bottom[0]} ${bottom[1]}L${left[0]} ${left[1]}Z`} className="plate" />
              {Array.from({ length: CITY.cols - 1 }, (_, c) => {
                const a: [number, number] = [top[0] + (c + 1) * CITY.hw, top[1] + (c + 1) * CITY.hh];
                return <line key={`c${c}`} x1={a[0]} y1={a[1]} x2={a[0] - city.rows * CITY.hw} y2={a[1] + city.rows * CITY.hh} className="grid" />;
              })}
              {Array.from({ length: city.rows - 1 }, (_, r) => {
                const a: [number, number] = [top[0] - (r + 1) * CITY.hw, top[1] + (r + 1) * CITY.hh];
                return <line key={`r${r}`} x1={a[0]} y1={a[1]} x2={a[0] + CITY.cols * CITY.hw} y2={a[1] + CITY.cols * CITY.hh} className="grid" />;
              })}
            </g>

            <g className="ac-routes" aria-hidden>
              {city.lots.filter((lot) => lot.key !== selected.key).map((lot) => <path key={lot.key} d={routePath(city.root, lot)} className={`route s-${pathByKey.get(lot.key)!.state}`} />)}
              <path d={routePath(city.root, selectedLot)} className="route-halo" />
              <path d={routePath(city.root, selectedLot)} className="route is-selected" />
              {events.map((event, index) => {
                const p = routePoint(city.root, selectedLot, event.date);
                const dx = events.slice(0, index).filter((other) => other.date.slice(0, 4) === event.date.slice(0, 4)).length * 9;
                return <circle key={event.id} cx={p.x + dx} cy={p.y} r="4.5" className={`route-event ${index === events.length - 1 ? 'last' : ''}`} />;
              })}
              <circle cx={city.root.x} cy={city.root.y} r="15" className="root" />
              <circle cx={city.root.x} cy={city.root.y} r="3" className="root-core" />
              <text x={city.root.x + 24} y={city.root.y + 4} className="root-label">DAEWOO GROUP · 1998</text>
            </g>

            <g className="ac-lots">
              {lotsInOrder.map((lot) => {
                const path = pathByKey.get(lot.key)!;
                const on = path.key === selected.key;
                const name = path.to || path.from;
                return <g
                  key={lot.key}
                  className={`ac-lot-group s-${path.state} ${on ? 'is-selected' : ''}`}
                  role="button"
                  tabIndex={-1}
                  aria-label={`${name} · ${stateLabel(path.state)}`}
                  aria-pressed={on}
                  onClick={() => choose(path.key)}
                >
                  <title>{path.from}{path.to ? ` → ${path.to}` : ''} · {stateLabel(path.state)}</title>
                  <path d={lotOutline(lot.x, lot.y)} className="lot" />
                  {on && <path d={lotOutline(lot.x, lot.y, 1.02)} className="lot-ring" />}
                  {(path.state === 'live' || path.state === 'last') && <Building lot={lot} state={path.state} selected={on} />}
                  {path.state === 'ended' && <path d={`M${lot.x - 9} ${lot.y - 6}L${lot.x + 9} ${lot.y + 6}M${lot.x + 9} ${lot.y - 6}L${lot.x - 9} ${lot.y + 6}`} className="mark-ended" />}
                </g>;
              })}
            </g>

            {/* The selected route again, dashed, above the buildings: it stays traceable behind front towers. */}
            <path d={routePath(city.root, selectedLot)} className="ac-route-through" aria-hidden />

            {/* Each name sits on its own lot, in front of its building. The lot spacing leaves this strip clear
                of the building two rows ahead, and the layer is drawn last so nothing paints over it. */}
            <g className="ac-labels" aria-hidden>
              {city.lots.map((lot) => {
                const path = pathByKey.get(lot.key)!;
                const on = path.key === selected.key;
                return <text key={lot.key} x={lot.x} y={lot.y + CITY.labelOffset} textAnchor="middle" className={`lot-label ${on ? 'is-selected' : ''}`} onClick={() => choose(path.key)}>{lot.label}</text>;
              })}
            </g>
          </svg>
          <p className="ac-hint">{ko ? '건물 선택 · 이름 검색 · 화살표 키 → 아래 계보와 오른쪽 사건이 바뀝니다' : 'Click a building, search a name or use the arrow keys → the lineage below and the events on the right follow'}</p>
        </div>

        <aside className="ac-drawer" aria-live="polite">
          <div className="ac-drawer-kicker">{ko ? '선택 경로' : 'Selected path'} · {String(selectedIndex + 1).padStart(2, '0')} / {model.paths.length}</div>
          <h2>{selected.to || selected.from}</h2>
          <div className="ac-drawer-sub">{selected.from}{selected.to ? ` → ${selected.to}` : ''}</div>
          <div className="ac-drawer-meta"><span className={`s-${selected.state}`}>{stateLabel(selected.state)} · {selected.asOf ?? selected.recordThrough}</span><span>{events.length} {ko ? '사건' : 'events'} · {selected.sourceIds.length} {ko ? '인용 근거' : 'citations'}</span></div>
          <ol className="ac-events">
            {events.map((event) => {
              const sourceId = event.sources[0]?.doc_id ?? '';
              const source = PublicRepo.source(sourceId);
              return <li key={event.id}>
                <button onClick={() => onFilm(event.id)}>
                  <time>{event.date}</time>
                  <b>{ko ? event.title.ko : (event.title.en ?? event.title.ko)}</b>
                  <small>{source ? `${publisherIn(source.publisher, lang)} · ${source.published_at}` : sourceId} · {ko ? '원문' : 'Article'} ▸</small>
                </button>
              </li>;
            })}
          </ol>
          <div className="ac-actions">
            {onTerminal && <button onClick={() => onTerminal(`LINEAGE ${selected.ref}`)}>{ko ? '1998 방식으로 읽기' : 'Read it as 1998'} ▸</button>}
            <button onClick={onExplore}>{ko ? '그래프와 전체 출처' : 'Graph and all sources'} →</button>
            <button onClick={onAsk}>{ko ? '아카이브에 묻기' : 'Ask the archive'} ✦</button>
          </div>
        </aside>
      </div>

      <footer className="ac-foot">
        <span>{ko ? '건물의 모양·크기·위치는 탐색용 표식이며 기업 규모나 순위를 뜻하지 않습니다. 일러스트는 옛 회사 이름에 적힌 업종에서 고른 그림입니다.' : 'Building shape, size and position are for navigation and do not stand for company size or rank. Illustrations follow the industry word in the former company name.'}</span>
        <span>{ko ? `사건 ${model.events.length}건 · 출처 ${model.sourceCount}건 · ${model.lastVerified} 기준` : `${model.events.length} events · ${model.sourceCount} sources · as of ${model.lastVerified}`}</span>
      </footer>
    </div>
  );
}
