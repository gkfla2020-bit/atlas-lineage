'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Lang } from '@/lib/types';
import { publisherIn } from '@/lib/archive/load';
import { PublicRepo } from '@/lib/archive/repo';
import { layoutBotanical, yearToY, type BotanicalPathLayout } from '@/lib/botanical/layout';
import { buildBotanicalModel, type BotanicalEvent, type BotanicalPathState } from '@/lib/botanical/model';
import './botanical.css';

export const STATE_LABEL: Record<BotanicalPathState, { en: string; ko: string }> = {
  live: { en: 'Still here', ko: '아직 여기에' },
  last: { en: 'Last known', ko: '마지막 확인' },
  ended: { en: 'Ended', ko: '종료' },
  gap: { en: 'Record gap', ko: '후계 기록 없음' },
};

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onExplore: () => void;
  onAsk: () => void;
  onTerminal?: (cmd: string) => void;
  initialCompanyKey?: string | null;
  /** Reports the selected path so the other version opens on the same company. */
  onSelect?: (companyKey: string) => void;
}

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 720px)');
    const update = () => setNarrow(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return narrow;
}

function marker(path: BotanicalPathLayout, selected: boolean) {
  const cls = selected ? ' is-selected' : '';
  if (path.state === 'live') return <><circle cx={path.x} cy={path.stopY} r="3.8" className={`bt-state bt-live${cls}`} /><line x1={path.x} y1={path.stopY + 4} x2={path.x} y2={path.stopY + 10} className={`bt-source-tick${cls}`} /></>;
  if (path.state === 'last') return <><circle cx={path.x} cy={path.stopY} r="5" className={`bt-state bt-last${cls}`} /><circle cx={path.x} cy={path.stopY} r="1.6" className="bt-last-core" /></>;
  if (path.state === 'ended') return <line x1={path.x - 7} y1={path.stopY} x2={path.x + 7} y2={path.stopY} className={`bt-state bt-ended${cls}`} />;
  return <circle cx={path.x} cy={path.stopY} r="4.5" className={`bt-state bt-gap${cls}`} />;
}

function shortEventTitle(title: string, max = 34) {
  return title.length > max ? `${title.slice(0, max - 1)}…` : title;
}

export const EVENT_KIND_LABEL = {
  split: { en: 'SPLIT', ko: '분할' },
  acquisition: { en: 'NEW OWNER', ko: '인수' },
  rename: { en: 'RENAME', ko: '사명 변경' },
  support: { en: 'SUPPORT / WORKOUT', ko: '지원·워크아웃' },
  ended: { en: 'ENDED', ko: '종료' },
  record: { en: 'RECORD', ko: '기록' },
} as const;

type EventKind = keyof typeof EVENT_KIND_LABEL;

export function eventKind(type: string): EventKind {
  if (['split', 'big-deal', 'separation'].includes(type)) return 'split';
  if (['acquisition', 'acquired', 'acquisition-decision', 'merger', 'merged', 'sale'].includes(type)) return 'acquisition';
  if (['rename', 'renamed', 'launch'].includes(type)) return 'rename';
  if (['creditor-support', 'creditor-control', 'workout', 'workout-exit', 'approval'].includes(type)) return 'support';
  if (['liquidation', 'default', 'breakup', 'death'].includes(type)) return 'ended';
  return 'record';
}

function eventMarker(event: BotanicalEvent, x: number, y: number, selected: boolean) {
  const kind = eventKind(event.type);
  const cls = `bt-event-mark kind-${kind} ${event.key ? 'key' : ''} ${selected ? 'is-selected' : ''}`;
  if (kind === 'split') return <path d={`M${x} ${y - 5}V${y - 1}M${x} ${y - 1}L${x - 5} ${y + 4}M${x} ${y - 1}L${x + 5} ${y + 4}`} className={cls} />;
  if (kind === 'acquisition') return <rect x={x - 4} y={y - 4} width="8" height="8" transform={`rotate(45 ${x} ${y})`} className={cls} />;
  if (kind === 'rename') return <rect x={x - 5} y={y - 3.5} width="10" height="7" rx="2" className={cls} />;
  if (kind === 'support') return <><circle cx={x} cy={y} r="5" className={cls} /><circle cx={x} cy={y} r="2" className={`${cls} inner`} /></>;
  if (kind === 'ended') return <path d={`M${x - 5} ${y - 5}L${x + 5} ${y + 5}M${x + 5} ${y - 5}L${x - 5} ${y + 5}`} className={cls} />;
  return <circle cx={x} cy={y} r={event.key || selected ? 4 : 2.8} className={cls} />;
}

export default function BotanicalCanvas({ lang, onFilm, onExplore, onAsk, onTerminal, initialCompanyKey, onSelect }: Props) {
  const ko = lang === 'ko';
  const stateLabel = (state: BotanicalPathState) => STATE_LABEL[state][ko ? 'ko' : 'en'];
  const narrow = useNarrow();
  const model = useMemo(() => buildBotanicalModel(lang, PublicRepo), [lang]);
  const layout = useMemo(() => layoutBotanical(model, narrow ? 'mobile' : 'desktop'), [model, narrow]);
  const defaultKey = initialCompanyKey && model.paths.some((path) => path.key === initialCompanyKey) ? initialCompanyKey : 'daewoo-shipbuilding';
  const [selectedKey, setSelectedKey] = useState(defaultKey);
  const [year, setYear] = useState(2026);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (initialCompanyKey && model.paths.some((path) => path.key === initialCompanyKey)) setSelectedKey(initialCompanyKey);
  }, [initialCompanyKey, model.paths]);
  useEffect(() => { onSelect?.(selectedKey); }, [selectedKey, onSelect]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setYear((current) => {
        if (current >= 2026) {
          setPlaying(false);
          return 2026;
        }
        return current + 1;
      });
    }, 180);
    return () => window.clearInterval(timer);
  }, [playing]);

  const selected = model.paths.find((path) => path.key === selectedKey) ?? model.paths[0]!;
  const selectedLayout = layout.paths.find((path) => path.key === selected.key)!;
  const selectedEvents = selected.eventIds.map((id) => PublicRepo.publicEvent(id)).filter((event) => event !== null).sort((a, b) => a.date.localeCompare(b.date));
  const selectedLabelY = useMemo(() => {
    const positions = new Map<string, number>();
    let previous = Number.NEGATIVE_INFINITY;
    for (const event of layout.events.filter((item) => item.points.some((point) => point.companyKey === selected.key)).sort((a, b) => a.y - b.y)) {
      const y = Math.max(event.y - 11, previous + 48);
      positions.set(event.id, y);
      previous = y;
    }
    return positions;
  }, [layout.events, selected.key]);
  const visibleY = yearToY(year + 0.9, layout.mode);
  const families = [...new Map(layout.paths.map((path) => [path.familyKey, path.familyX])).entries()];
  const familyGroups = useMemo(() => {
    const groups = new Map<string, typeof layout.paths>();
    for (const path of layout.paths) groups.set(path.familyKey, [...(groups.get(path.familyKey) ?? []), path]);
    return [...groups.entries()].flatMap(([key, paths]) => {
      if (paths.length < 2) return [];
      const parent = layout.paths.find((path) => path.key === key);
      return [{ key, label: parent?.from ?? key, minX: Math.min(...paths.map((path) => path.x)), maxX: Math.max(...paths.map((path) => path.x)) }];
    });
  }, [layout.paths]);
  const statusOrder: BotanicalPathState[] = ['live', 'last', 'ended', 'gap'];

  const play = () => {
    if (playing) return setPlaying(false);
    if (year >= 2026) setYear(1998);
    setPlaying(true);
  };

  return (
    <div className={`botanical bt-relief has-selection ${narrow ? 'narrow' : ''}`}>
      <header className="bt-head">
        <div className="bt-kicker">ATLAS LINEAGE · ROOT MAP · 2026</div>
        <h1>{ko ? '열여덟 갈래의 현재.' : 'Where eighteen paths stand today.'}</h1>
        <p>{ko ? `${model.counts.live}개 줄기는 지금도 이어집니다. 기록이 끊긴 곳에는 연결선을 만들지 않았습니다.` : `${model.counts.live} paths are still here. Where the archive stops, we draw no lineage.`}</p>
      </header>

      <div className="bt-sticky">
        <section className="bt-selected" aria-live="polite">
          <b>{ko ? '선택 경로' : 'Selected path'} · {stateLabel(selected.state)}</b>
          <strong>{selected.from}{selected.to ? ` → ${selected.to}` : ''}</strong>
          <span>{selected.eventIds.length} {ko ? '사건' : 'events'} · {selected.sourceIds.length} {ko ? '인용 근거' : 'citations'} · {selected.asOf ?? selected.recordThrough}</span>
        </section>
        <div className="bt-sticky-year"><span>{ko ? '현재 위치' : 'Current year'}</span><b className="num">{year}</b></div>
        <div className="bt-counts" aria-label={ko ? '상태별 경로 수' : 'Path counts by state'}>
          {statusOrder.map((state) => <button key={state} className={`s-${state}`} onClick={() => setSelectedKey(model.paths.find((path) => path.state === state)!.key)}><b>{model.counts[state]}</b>{stateLabel(state)}</button>)}
        </div>
      </div>

      <div className="bt-map-wrap">
        <svg className="bt-map" viewBox={`0 0 ${layout.dimensions.width} ${layout.dimensions.height}`} role="img" aria-label={ko ? '대우그룹 최종 계보 지도' : 'Final Daewoo lineage map'}>
          <g aria-hidden>
            {[1998, 1999, 2000, 2005, 2010, 2015, 2020, 2023, 2026].map((tick) => {
              const y = yearToY(tick, layout.mode);
              const startX = narrow ? 20 : 280;
              const endX = layout.dimensions.width - (narrow ? 15 : 60);
              return <g key={tick}>
                {!narrow && <path d={`M${startX} ${y}H${endX}L${endX + 24} ${y - 12}H${startX + 24}Z`} className="bt-strata-plane" />}
                <line x1={startX} y1={y} x2={endX} y2={y} className="bt-strata" />
                <text x={narrow ? 8 : 284} y={y - 7} className="bt-year">{tick}</text>
              </g>;
            })}
          </g>

          {!narrow && <g className="bt-prehistory">
            <circle cx={layout.dimensions.rootX} cy={yearToY(1967, layout.mode)} r="6" />
            <line x1={layout.dimensions.rootX} y1={yearToY(1967, layout.mode) + 6} x2={layout.dimensions.rootX} y2={layout.dimensions.rootY - 13} />
            <text x={layout.dimensions.rootX + 12} y={yearToY(1967, layout.mode) - 1}>DAEWOO INDUSTRIAL · 1967</text>
          </g>}
          <g className="bt-origin">
            <circle cx={layout.dimensions.rootX} cy={layout.dimensions.rootY} r={narrow ? 12 : 13} />
            <circle cx={layout.dimensions.rootX} cy={layout.dimensions.rootY} r="2.5" className="bt-origin-core" />
            <text x={layout.dimensions.rootX + (narrow ? 18 : 20)} y={layout.dimensions.rootY - 1}>DAEWOO GROUP</text>
            <text x={layout.dimensions.rootX + (narrow ? 18 : 20)} y={layout.dimensions.rootY + 11} className="sub">ONE ROOT · 1998</text>
          </g>

          {year >= 1999 && families.map(([familyKey, x], index) => {
            const on = selectedLayout.familyKey === familyKey;
            return <path key={familyKey} d={`M${layout.dimensions.rootX} ${layout.dimensions.rootY + 13} C${layout.dimensions.rootX} ${layout.dimensions.familyY - 22} ${x} ${layout.dimensions.familyY - 16} ${x} ${layout.dimensions.familyY}`} className={`bt-family ${on ? 'is-selected' : ''}`} style={{ ['--i' as string]: index }} />;
          })}

          {year >= 2000 && layout.paths.map((path) => {
            const on = selected.key === path.key;
            return <path key={`fork-${path.key}`} d={`M${path.familyX} ${layout.dimensions.familyY} C${path.familyX} ${layout.dimensions.trackY - 14} ${path.x} ${layout.dimensions.trackY - 10} ${path.x} ${layout.dimensions.trackY}`} className={`bt-fork ${on ? 'is-selected' : ''}`} />;
          })}

          {year >= 2000 && !narrow && familyGroups.map((group) => <g key={`family-label-${group.key}`} className="bt-family-group">
            <path d={`M${group.minX} ${layout.dimensions.trackY - 7}V${layout.dimensions.trackY - 13}H${group.maxX}V${layout.dimensions.trackY - 7}`} />
            <text x={(group.minX + group.maxX) / 2} y={layout.dimensions.trackY - 18} textAnchor="middle">{group.label} · {ko ? '분기' : 'split family'}</text>
          </g>)}

          {layout.paths.map((path) => {
            const end = Math.min(path.stopY, visibleY);
            if (end <= layout.dimensions.trackY || year < 2000) return null;
            const on = selected.key === path.key;
            return <g key={`track-${path.key}`}>
              <path d={`M${path.x} ${layout.dimensions.trackY} V${end}`} className={`bt-track s-${path.state} ${on ? 'is-selected' : ''}`} />
              <path d={`M${path.x} ${layout.dimensions.trackY} V${path.stopY}`} className="bt-hit" onClick={() => setSelectedKey(path.key)}><title>{path.from}{path.to ? ` → ${path.to}` : ''}</title></path>
            </g>;
          })}

          {year >= 2000 && <path d={`M${layout.dimensions.rootX} ${layout.dimensions.trackY} V${Math.min(visibleY, yearToY(2026, layout.mode))}`} className="bt-context" aria-hidden />}

          {layout.events.filter((event) => event.year <= year).map((event) => <g key={event.id} className={`bt-event ${event.companyKeys.length === 0 ? 'is-context' : ''} ${event.points.some((point) => point.companyKey === selected.key) ? 'is-selected-event' : ''}`}><title>{event.date} · {lang === 'ko' ? event.title.ko : event.title.en} · {event.sourceIds.join(', ')}</title>{event.points.map((point, index) => {
            const on = point.companyKey === selected.key;
            const showLabel = !narrow && (on || (!point.companyKey && event.key));
            const selectedRail = on && !narrow;
            const labelLeft = !selectedRail && point.x > layout.dimensions.width - 310;
            const labelX = selectedRail ? 66 : point.x + (labelLeft ? -10 : 10);
            const labelY = on ? (selectedLabelY.get(event.id) ?? point.y - 11) : point.y - 11;
            const anchor = selectedRail ? 'start' : (labelLeft ? 'end' : 'start');
            const title = lang === 'ko' ? event.title.ko : event.title.en;
            const kind = eventKind(event.type);
            const kindLabel = EVENT_KIND_LABEL[kind][ko ? 'ko' : 'en'];
            const source = PublicRepo.source(event.sourceIds[0] ?? '');
            const sourceLabel = source ? `${publisherIn(source.publisher, lang)} · ${source.published_at}` : (event.sourceIds[0] ?? '');
            return <g key={`${point.companyKey ?? 'context'}-${index}`} className={showLabel ? 'bt-event-labelled' : undefined} role={showLabel ? 'button' : undefined} tabIndex={showLabel ? 0 : undefined} onClick={showLabel ? () => onFilm(event.id) : undefined} onKeyDown={showLabel ? (keyEvent) => { if (keyEvent.key === 'Enter' || keyEvent.key === ' ') { keyEvent.preventDefault(); onFilm(event.id); } } : undefined}>
              {eventMarker(event, point.x, point.y, on)}
              <line x1={point.x} y1={point.y + 5} x2={point.x} y2={point.y + 9} className={on ? 'is-selected' : ''} />
              {selectedRail && <rect x="54" y={labelY - 18} width="222" height="43" rx="2" className="bt-event-annotation-bg" />}
              {showLabel && (selectedRail || Math.abs(labelY - (point.y - 11)) > 1) && <line x1={point.x + (labelLeft ? -5 : 5)} y1={point.y} x2={selectedRail ? 276 : labelX} y2={labelY + 2} className="bt-event-leader" />}
              {showLabel && <text x={labelX} y={labelY} textAnchor={anchor} className={on ? 'is-selected' : 'context'}>
                <tspan x={labelX} className="date">{event.date} · {kindLabel}</tspan>
                <tspan x={labelX} dy="12" className="title">{shortEventTitle(title)}</tspan>
                <tspan x={labelX} dy="10" className="source">{sourceLabel}</tspan>
              </text>}
            </g>;
          })}</g>)}

          {layout.paths.map((path) => {
            const reached = year >= path.recordThrough;
            if (!reached) return null;
            const on = selected.key === path.key;
            const label = narrow ? String(path.no ?? path.index + 1).padStart(2, '0') : (path.to || path.from);
            return <g key={`end-${path.key}`} className={`bt-end ${on ? 'is-selected' : ''}`} data-path={path.key}>
              {marker(path, on)}
              <line x1={path.x} y1={path.stopY + 6} x2={path.x} y2={path.labelY - 11} className="bt-guide" />
              <text x={path.x} y={path.labelY} textAnchor="middle" className={`${on ? 'is-selected' : ''}`} role="button" tabIndex={0} onClick={() => setSelectedKey(path.key)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedKey(path.key); } }}>{label}</text>
              {!narrow && <text x={path.x} y={path.labelY + 10} textAnchor="middle" className="note">{stateLabel(path.state)} · {path.asOf ?? path.recordThrough}</text>}
            </g>;
          })}
        </svg>
      </div>

      <div className="bt-controls">
        <button onClick={play}>{playing ? '❚❚' : '▶'} {ko ? '1998 → 2026 재생' : 'Play 1998 → 2026'}</button>
        <label><span className="num">{year}</span><input type="range" min="1998" max="2026" value={year} onChange={(event) => { setPlaying(false); setYear(Number(event.target.value)); }} aria-label={ko ? '연도' : 'Year'} /></label>
      </div>

      {narrow && <section className="bt-mobile-index"><h2>18 PATHS · {ko ? '번호를 눌러 선택' : 'Tap a number'}</h2>{statusOrder.map((state) => <div key={state} className={`bt-mobile-state s-${state}`}><h3><b>{model.counts[state]}</b>{stateLabel(state)}</h3><ul>{model.paths.filter((path) => path.state === state).map((path) => <li key={path.key}><button className={selected.key === path.key ? 'on' : ''} onClick={() => setSelectedKey(path.key)}><b>{String(path.no ?? model.paths.indexOf(path) + 1).padStart(2, '0')}</b>{path.to || path.from}<small>{path.asOf ?? path.recordThrough}</small></button></li>)}</ul></div>)}</section>}

      <section className="bt-evidence">
        <h2>{ko ? '선택 경로의 사건과 기사' : 'Events and articles on the selected path'}</h2>
        <ol>{selectedEvents.map((event) => <li key={event.id}><span className="num">{event.date}</span><span>{lang === 'ko' ? event.title.ko : (event.title.en ?? event.title.ko)}</span><button onClick={() => onFilm(event.id)}>{ko ? '원문' : 'Article'} ▸</button></li>)}</ol>
      </section>

      <footer className="bt-actions">
        {onTerminal && <button onClick={() => onTerminal(`LINEAGE ${selected.ref}`)}>{ko ? '1998 방식으로 읽기' : 'Read it as 1998'} ▸</button>}
        <button onClick={onExplore}>{ko ? '그래프와 전체 출처' : 'Graph and all sources'} →</button>
        <button onClick={onAsk}>{ko ? '아카이브에 묻기' : 'Ask the archive'} ✦</button>
        <p>{ko ? `사건 ${model.events.length}건 · 출처 ${model.sourceCount}건 · ${model.lastVerified} 기준 · 투자 자문이 아닌 기록입니다.` : `${model.events.length} events · ${model.sourceCount} sources · as of ${model.lastVerified} · a record, not investment advice.`}</p>
      </footer>
    </div>
  );
}
