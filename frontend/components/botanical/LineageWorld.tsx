'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Lang } from '@/lib/types';
import { PublicRepo } from '@/lib/archive/repo';
import type { GlobalSource } from '@/lib/archive/global';
import { buildBotanicalModel } from '@/lib/botanical/model';
import { ATLAS_GROUP_COUNT, CAMERAS, WORLD, cameraFor, labelSides, layoutWorld, tweenViewBox, type Realm, type ViewBox } from '@/lib/botanical/world';
import { STATE_LABEL } from './BotanicalCanvas';
import './archive-city.css';
import './time-city.css';
import './lineage-world.css';
import './ink-tone.css';

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onExplore: () => void;
  onAsk: () => void;
  onTerminal?: (cmd: string) => void;
  initialCompanyKey?: string | null;
  onSelect?: (companyKey: string) => void;
  /** Open one company in the time machine city (VER 3). */
  onOpenCity?: (companyKey: string) => void;
}

type Selection = { kind: 'district'; id: string } | { kind: 'us'; id: string } | { kind: 'chamber' } | { kind: 'sealed'; index: number } | { kind: 'gate' } | null;

const REALMS: { id: Realm; ko: string; en: string }[] = [
  { id: 'world', ko: '세계', en: 'World' },
  { id: 'korea', ko: '오늘의 그룹', en: 'Groups today' },
  { id: 'under', ko: '사라진 그룹의 지층', en: 'Vanished groups' },
  { id: 'us', ko: '미국 비교 대륙', en: 'US comparison' },
  { id: 'gate', ko: '1998 관문', en: '1998 gate' },
];

const rh = (x: number, y: number, hw: number, hh: number) => `M${x} ${y - hh}L${x + hw} ${y}L${x} ${y + hh}L${x - hw} ${y}Z`;

/** An isometric block standing on (x, y): one footprint and height per kind, never sized by data. */
function Prism({ x, y, bw, h, ratio, className = '' }: { x: number; y: number; bw: number; h: number; ratio: number; className?: string }) {
  const bh = bw * ratio, t = y - h;
  const windows: ReactNode[] = [];
  for (let k = 0; k < Math.floor((h - 6) / 8); k++) {
    const z = 5 + k * 8;
    windows.push(<path key={k} className="win" d={`M${x - bw * .85} ${y + bh * .15 - z}L${x - bw * .15} ${y + bh * .85 - z}L${x - bw * .15} ${y + bh * .85 - z - 3}L${x - bw * .85} ${y + bh * .15 - z - 3}Z`} />);
  }
  return <g className={`lw-prism ${className}`}>
    <path className="l" d={`M${x - bw} ${y}L${x} ${y + bh}L${x} ${t + bh}L${x - bw} ${t}Z`} />
    <path className="r" d={`M${x} ${y + bh}L${x + bw} ${y}L${x + bw} ${t}L${x} ${t + bh}Z`} />
    <path className="t" d={`M${x} ${t - bh}L${x + bw} ${t}L${x} ${t + bh}L${x - bw} ${t}Z`} />
    {windows}
  </g>;
}

function useMedia(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatch(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return match;
}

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

export default function LineageWorld({ lang, onExplore, onAsk, onTerminal, onSelect, onOpenCity }: Props) {
  const ko = lang === 'ko';
  const model = useMemo(() => buildBotanicalModel(lang, PublicRepo), [lang]);
  const world = useMemo(() => layoutWorld(model, PublicRepo, lang), [model, lang]);
  // Names at 15 world units: Hangul about one em per character, Latin about 0.55 em.
  const sides = useMemo(() => labelSides(world.districts, (t) => [...t].reduce((w, ch) => w + (/[\u3131-\uD79D]/.test(ch) ? 15 : 8.4), 0)), [world]);
  const [realm, setRealm] = useState<Realm>('world');
  const [selection, setSelection] = useState<Selection>(null);
  const [view, setView] = useState<ViewBox>(CAMERAS.world);
  const viewRef = useRef<ViewBox>(CAMERAS.world);
  const reduce = useReducedMotion();
  const panelOpen = selection !== null;
  const stacked = useMedia('(max-width: 1100px)');

  useEffect(() => {
    const from = viewRef.current, to = cameraFor(realm, panelOpen && !stacked);
    if (reduce) { viewRef.current = to; setView(to); return; }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 750);
      const next = tweenViewBox(from, to, t);
      viewRef.current = next;
      setView(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [realm, reduce, panelOpen, stacked]);

  const go = (next: Realm, pick: Selection = null) => { setRealm(next); setSelection(pick); };
  const onStageKey = (event: KeyboardEvent) => { if (event.key === 'Escape') go('world'); };
  const act = (fn: () => void) => ({
    onClick: fn,
    onKeyDown: (event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fn(); } },
  });

  const { korea, us, chamber, gate } = world;
  const ratio = world.hh / world.hw, uratio = world.uhh / world.uhw;
  const chamberCenter = { x: chamber.x + chamber.w / 2, y: chamber.y + (chamber.w * ratio) / 2 };
  const selectedDistrict = selection?.kind === 'district' ? world.districts.find((d) => d.id === selection.id) ?? null : null;
  const selectedUS = selection?.kind === 'us' ? us.lots.find((c) => c.id === selection.id) ?? null : null;
  const strata: [number, string][] = [[34, ko ? '2026 · 오늘의 기업집단' : '2026 · groups today'], [110, ko ? '2000 · 해체' : '2000 · breakup'], [170, ko ? '1999 · 워크아웃' : '1999 · workout'], [240, ko ? '1998 · 하나의 그룹' : '1998 · one group']];
  const era = PublicRepo.group.eraEvidence;
  const eraQuotes = [era.founded?.[0], era.peakRank?.[0]].filter((q) => q != null);
  const district = (id: string | null) => world.districts.find((d) => d.id === id);

  useEffect(() => { if (selectedDistrict) onSelect?.(selectedDistrict.companies[0]!.key); }, [selectedDistrict, onSelect]);

  const lotsInOrder = [...korea.lots].sort((a, b) => a.depth - b.depth || a.x - b.x);
  const labelFor = (outcome: typeof us.lots[number]['outcome']) => {
    if (!outcome) return '';
    const title = ko ? outcome.title.ko : (outcome.title.en ?? outcome.title.ko);
    const head = title.split(':')[0]!.trim();
    const short = head.length > 26 ? `${head.slice(0, 25)}…` : head;
    const year = outcome.date.slice(0, 4);
    return short.includes(year) ? short : `${year} · ${short}`;
  };

  return (
    <div className="archive-city lineage-world tone-ink">
      <header className="ac-head">
        <div>
          <div className="ac-kicker">{ko ? '세계 · 하나의 지도, 네 개의 영역' : 'World · one map, four realms'}</div>
          <h1>{ko ? '지상에는 오늘의 그룹이, 지하에는 사라진 그룹이 있다.' : 'Today’s groups above ground, the vanished ones below.'}</h1>
          <p>{ko ? '1998 관문으로 들어가 지층을 따라 오르면 오늘의 기업집단이 나오고, 바다 건너에는 같은 시기 미국 회사들의 결말이 있습니다. 영역을 누르면 카메라가 그곳으로 갑니다.' : 'Enter through the 1998 gate, climb the strata to today’s business groups, and cross the sea to the outcomes of US companies from the same years. Pick a realm and the camera goes there.'}</p>
        </div>
        <nav className="lw-zoom" aria-label={ko ? '확대 단계' : 'Zoom levels'}>
          {REALMS.map((item, index) => <button key={item.id} className={realm === item.id ? 'on' : ''} aria-pressed={realm === item.id} onClick={() => go(item.id, item.id === 'under' ? { kind: 'chamber' } : item.id === 'gate' ? { kind: 'gate' } : null)}><b>{index + 1}</b>{ko ? item.ko : item.en}</button>)}
        </nav>
      </header>

      <div className="ac-body lw-body">
        <div className="ac-stage lw-stage" tabIndex={0} onKeyDown={onStageKey} aria-label={ko ? '리니지 월드. Esc로 전체 보기.' : 'Lineage world. Esc shows the whole map.'}>
          <svg viewBox={view.join(' ')} role="img" aria-label={ko ? '오늘의 기업집단, 사라진 그룹의 지층, 미국 비교 대륙, 1998 관문이 있는 세계 지도' : 'A world map of today’s groups, the strata of vanished groups, the US comparison and the 1998 gate'}>
            <rect x="0" y="0" width={WORLD.width} height={WORLD.height} className="lw-sky" onClick={() => go('world')} />

            {/* below ground */}
            <g className="lw-earth">
              <path className="side-l" d={`M${korea.left.x} ${korea.left.y}L${korea.bottom.x} ${korea.bottom.y}V${korea.bottom.y + korea.depth}L${korea.left.x} ${korea.left.y + korea.depth}Z`} />
              <path className="side-r" d={`M${korea.bottom.x} ${korea.bottom.y}L${korea.right.x} ${korea.right.y}V${korea.right.y + korea.depth}L${korea.bottom.x} ${korea.bottom.y + korea.depth}Z`} />
              {strata.map(([d, label]) => <g key={label}>
                <path className="stratum" d={`M${korea.left.x} ${korea.left.y + d}L${korea.bottom.x} ${korea.bottom.y + d}L${korea.right.x} ${korea.right.y + d}`} />
                <text x={korea.left.x - 10} y={korea.left.y + d + 3} textAnchor="end" className="lw-small">{label}</text>
              </g>)}
              {world.sealed.map((s, index) => <g key={index} className={`lw-sealed ${selection?.kind === 'sealed' && selection.index === index ? 'on' : ''}`} role="button" tabIndex={0} aria-label={ko ? '봉인된 지층' : 'Sealed stratum'} {...act(() => go('under', { kind: 'sealed', index }))}>
                <path d={`M${s.x} ${s.y}l${s.w} ${s.w * ratio}l0 60l${-s.w} ${-s.w * ratio}Z`} />
                <text x={s.x + 8} y={s.y + s.w * ratio * .5 + 34} className="lw-small">{ko ? '봉인' : 'Sealed'}</text>
              </g>)}
              <g className={`lw-chamber ${selection?.kind === 'chamber' ? 'on' : ''}`} role="button" tabIndex={0} aria-label={ko ? '대우그룹 지층' : 'Daewoo Group stratum'} {...act(() => go('under', { kind: 'chamber' }))}>
                <path d={`M${chamber.x} ${chamber.y}l${chamber.w} ${chamber.w * ratio}l0 60l${-chamber.w} ${-chamber.w * ratio}Z`} />
                <text x={chamber.x + 8} y={chamber.y + chamber.w * ratio * .5 + 34} className="lw-label">{ko ? '대우그룹 · 발굴됨' : 'Daewoo Group · excavated'}</text>
              </g>
            </g>

            {/* above ground */}
            <path className="lw-plate" d={`M${korea.top.x} ${korea.top.y}L${korea.right.x} ${korea.right.y}L${korea.bottom.x} ${korea.bottom.y}L${korea.left.x} ${korea.left.y}Z`} />
            <g className="lw-roots" aria-hidden>
              {world.districts.map((d) => <path key={d.id} className={selectedDistrict?.id === d.id ? 'on' : ''} d={`M${chamberCenter.x} ${chamberCenter.y}C${chamberCenter.x} ${chamberCenter.y - 120} ${d.x} ${d.y + 140} ${d.x} ${d.y + 6}`} />)}
            </g>
            <g className="lw-lots">
              {lotsInOrder.map((lot) => {
                const d = district(lot.district);
                if (!d) return <g key={`${lot.c}-${lot.r}`} aria-hidden><path className="lw-lot" d={rh(lot.x, lot.y, world.hw * .84, world.hh * .84)} /><Prism x={lot.x} y={lot.y} bw={9} h={14} ratio={ratio} className="dim" /></g>;
                const on = selectedDistrict?.id === d.id;
                return <g key={d.id} className={`lw-district ${on ? 'on' : ''}`} role="button" tabIndex={0} aria-label={`${d.group} · ${d.companies.map((c) => c.to || c.from).join(', ')}`} {...act(() => go('korea', { kind: 'district', id: d.id }))}>
                  <path className="lw-lot" d={rh(lot.x, lot.y, world.hw * .84, world.hh * .84)} />
                  <Prism x={lot.x} y={lot.y} bw={11} h={46} ratio={ratio} className="lit" />
                  <circle cx={lot.x} cy={lot.y - 46 - 11 * ratio - 8} r="3" className="beacon" />
                </g>;
              })}
            </g>
            <g className="lw-names" aria-hidden>
              {world.districts.map((d) => <text key={d.id} x={d.x} y={sides.get(d.id) === 'above' ? d.y - 78 : d.y + 20} textAnchor="middle" className={selectedDistrict?.id === d.id ? 'on' : ''}>{d.group}</text>)}
            </g>
            <text x={korea.top.x} y={korea.top.y - 18} textAnchor="middle" className="lw-title teal">{ko ? `오늘의 기업집단 · ATLAS ${ATLAS_GROUP_COUNT}` : `Groups today · ATLAS ${ATLAS_GROUP_COUNT}`}</text>
            <text x={korea.top.x} y={korea.top.y - 4} textAnchor="middle" className="lw-small">{ko ? `불빛 = 대우의 조각이 있는 그룹 ${world.districts.length}곳 · 나머지는 이름을 붙이지 않음` : `Light = the ${world.districts.length} groups holding a Daewoo piece · the rest stay unnamed`}</text>

            {/* sea */}
            <g aria-hidden>{Array.from({ length: 9 }, (_, k) => <path key={k} className="lw-wave" d={`M1180 ${470 + k * 26}q40 -8 80 0t80 0t80 0`} />)}</g>

            {/* US comparison */}
            <g className="lw-us">
              <path className="side-l" d={`M${us.left.x} ${us.left.y}L${us.bottom.x} ${us.bottom.y}V${us.bottom.y + us.depth}L${us.left.x} ${us.left.y + us.depth}Z`} />
              <path className="side-r" d={`M${us.bottom.x} ${us.bottom.y}L${us.right.x} ${us.right.y}V${us.right.y + us.depth}L${us.bottom.x} ${us.bottom.y + us.depth}Z`} />
              <path className="lw-plate" d={`M${us.top.x} ${us.top.y}L${us.right.x} ${us.right.y}L${us.bottom.x} ${us.bottom.y}L${us.left.x} ${us.left.y}Z`} />
              {us.lots.map((c, index) => <g key={c.id} className={`lw-usco ${selectedUS?.id === c.id ? 'on' : ''}`} role="button" tabIndex={0} aria-label={`${c.name} · ${labelFor(c.outcome)}`} {...act(() => go('us', { kind: 'us', id: c.id }))}>
                <path className="lw-lot" d={rh(c.x, c.y, world.uhw * .84, world.uhh * .84)} />
                {c.standing ? <Prism x={c.x} y={c.y} bw={11} h={40} ratio={uratio} className={c.cohort === 'thrived' ? 'us-up' : 'us-mid'} /> : <path className="lw-x" d={`M${c.x - 7} ${c.y - 4}L${c.x + 7} ${c.y + 4}M${c.x + 7} ${c.y - 4}L${c.x - 7} ${c.y + 4}`} />}
                <text x={c.x + 14} y={c.y + 4} className="lw-num">{index + 1}</text>
              </g>)}
              <text x={us.top.x} y={us.top.y - 84} textAnchor="middle" className="lw-title amber">{ko ? `미국 비교 · SEC 공시 ${us.lots.length}개사` : `US comparison · ${us.lots.length} SEC filers`}</text>
              <text x={us.top.x} y={us.top.y - 70} textAnchor="middle" className="lw-small">{ko ? '같은 1998에서 출발 · 결말은 공시의 사건과 연도로' : 'Same 1998 start · outcomes by the filed event and year'}</text>
              <text x={1450} y={712} className="lw-small">{ko ? '번호 · 회사 · 결말을 정한 사건' : 'No. · company · deciding event'}</text>
              {us.lots.map((c, index) => {
                const lx = 1450 + (index < 5 ? 0 : 230), ly = 730 + (index % 5) * 26;
                return <g key={c.id} className="lw-uslegend" {...act(() => go('us', { kind: 'us', id: c.id }))}>
                  <text x={lx} y={ly} className="lw-num">{index + 1}</text>
                  <text x={lx + 16} y={ly} className={`n ${selectedUS?.id === c.id ? 'on' : ''}`}>{c.name}</text>
                  <text x={lx + 16} y={ly + 11} className={`o ${c.standing && c.cohort === 'thrived' ? 'up' : c.standing ? 'mid' : 'down'}`}>{labelFor(c.outcome)}</text>
                </g>;
              })}
            </g>

            {/* 1998 gate */}
            <g className={`lw-gate ${selection?.kind === 'gate' ? 'on' : ''}`} role="button" tabIndex={0} aria-label={ko ? '1998 관문: 터미널' : '1998 gate: the terminal'} {...act(() => go('gate', { kind: 'gate' }))}>
              <path className="base" d={rh(gate.x, gate.y + 40, 110, 60)} />
              <path className="body-l" d={`M${gate.x - 70} ${gate.y - 150}L${gate.x + 10} ${gate.y - 110}L${gate.x + 10} ${gate.y + 6}L${gate.x - 70} ${gate.y - 34}Z`} />
              <path className="body-r" d={`M${gate.x + 10} ${gate.y - 110}L${gate.x + 70} ${gate.y - 140}L${gate.x + 70} ${gate.y - 24}L${gate.x + 10} ${gate.y + 6}Z`} />
              <path className="screen" d={`M${gate.x - 60} ${gate.y - 136}L${gate.x + 2} ${gate.y - 105}L${gate.x + 2} ${gate.y - 22}L${gate.x - 60} ${gate.y - 52}Z`} />
              {['ATLAS-BBS', '1998', 'GO 2026_'].map((t, i) => <text key={t} x={gate.x - 54} y={gate.y - 108 + i * 18} className="crt" transform={`rotate(26 ${gate.x - 54} ${gate.y - 108 + i * 18})`}>{t}</text>)}
              <text x={gate.x} y={gate.y + 128} textAnchor="middle" className="lw-title crtc">{ko ? '1998 관문 · 터미널' : '1998 gate · terminal'}</text>
              <text x={gate.x} y={gate.y + 144} textAnchor="middle" className="lw-small">{ko ? '웹 · SSH · 텔넷이 같은 입구' : 'Web, SSH and telnet share this door'}</text>
            </g>
            <path className="lw-tunnel" d={`M${gate.x + 40} ${gate.y - 40}C${gate.x + 260} ${gate.y - 60} ${chamberCenter.x - 200} ${chamberCenter.y + 60} ${chamberCenter.x} ${chamberCenter.y}`} aria-hidden />
          </svg>
          <p className="ac-hint">{ko ? '영역·구역·건물을 누르면 카메라가 이동합니다 · 위 단계 버튼 또는 Esc로 전체 보기' : 'Click a realm, district or building to move the camera · use the levels above or Esc for the whole map'}</p>
        </div>

        {panelOpen && <aside className="ac-drawer lw-panel" aria-live="polite">
          <button className="lw-close" onClick={() => go('world')} aria-label={ko ? '닫고 전체 보기' : 'Close and show the whole map'}>{ko ? '× 전체 보기' : '× Whole map'}</button>
          {selectedDistrict && <>
            <div className="ac-drawer-kicker">{ko ? '오늘의 그룹' : 'Group today'}</div>
            <h2>{selectedDistrict.group}</h2>
            {selectedDistrict.atlasUrl && <a className="tc-atlas" href={selectedDistrict.atlasUrl} target="_blank" rel="noopener noreferrer">{ko ? `ATLAS에서 ${selectedDistrict.group} 보기` : `See ${selectedDistrict.group} on ATLAS`} ↗</a>}
            <div className="ac-drawer-meta"><span>{ko ? '대우에서 온 조각' : 'Pieces from Daewoo'}</span><span>{selectedDistrict.companies.length}</span></div>
            <ul className="lw-pieces">{selectedDistrict.companies.map((c) => <li key={c.key}>
              <b>{c.to || c.from}</b><small>{c.ref} · {c.from}{c.to ? ` → ${c.to}` : ''} · {STATE_LABEL[c.state][ko ? 'ko' : 'en']}</small>
              <div className="ac-actions">
                {onOpenCity && <button onClick={() => onOpenCity(c.key)}>{ko ? '타임머신 도시에서 열기' : 'Open in the time machine city'} →</button>}
                {onTerminal && <button onClick={() => onTerminal(`LINEAGE ${c.ref}`)}>{ko ? '1998 방식으로 읽기' : 'Read it as 1998'} ▸</button>}
              </div>
            </li>)}</ul>
          </>}

          {selection?.kind === 'chamber' && <>
            <div className="ac-drawer-kicker">{ko ? '사라진 그룹의 지층 · 발굴됨' : 'Vanished group · excavated'}</div>
            <h2>{ko ? PublicRepo.group.name.ko : PublicRepo.group.name.en}</h2>
            <div className="ac-drawer-meta"><span>{PublicRepo.group.era.founded} — {PublicRepo.group.era.dissolved}</span><span>{model.paths.length} {ko ? '경로' : 'paths'} · {model.events.length} {ko ? '사건' : 'events'}</span></div>
            <ol className="tc-film lw-quotes">{eraQuotes.map((q) => {
              const text = q.excerpt ?? '';
              return <li key={`${q.url}-${text.slice(0, 8)}`}>
                <small>{PublicRepo.source(q.id)?.publisher ?? q.id} · {q.publishedAt}</small>
                <b>{q.title}</b>
                {text && <blockquote>{text}<span>{[...text].length}{ko ? '자 · 원문 그대로' : ' characters · verbatim'}</span></blockquote>}
              </li>;
            })}</ol>
            <div className="ac-actions">
              {onOpenCity && <button onClick={() => onOpenCity('daewoo-shipbuilding')}>{ko ? '타임머신 도시로 들어가기' : 'Enter the time machine city'} →</button>}
              <button onClick={onExplore}>{ko ? '그래프와 전체 출처' : 'Graph and all sources'} →</button>
              <button onClick={onAsk}>{ko ? '아카이브에 묻기' : 'Ask the archive'} ✦</button>
            </div>
          </>}

          {selection?.kind === 'sealed' && <>
            <div className="ac-drawer-kicker">{ko ? '봉인된 지층' : 'Sealed stratum'}</div>
            <h2>{ko ? '아직 기록하지 않은 그룹' : 'A group not yet recorded'}</h2>
            <p className="lw-copy">{ko ? '이 지층에는 이름을 붙이지 않았습니다. 기록이 없는 곳에는 선도 이름도 만들지 않습니다. 새 그룹은 data/groups에 파일 하나를 더하면 이 지도에 열립니다.' : 'This stratum has no name: where there is no record we draw no line and give no name. A new group opens here when one file is added to data/groups.'}</p>
          </>}

          {selectedUS && <>
            <div className="ac-drawer-kicker">{ko ? '미국 비교 대륙 · SEC EDGAR' : 'US comparison · SEC EDGAR'}</div>
            <h2>{selectedUS.name}</h2>
            <div className="ac-drawer-meta"><span>{labelFor(selectedUS.outcome)}</span><span>{selectedUS.events.length} {ko ? '사건' : 'events'}</span></div>
            <ol className="ac-events">{selectedUS.events.map((event) => {
              const ref = event.sources[0];
              const source = ref ? (PublicRepo.source(ref.doc_id) as GlobalSource | null) : null;
              return <li key={event.id}><div className="lw-usevent">
                <time>{event.date}</time>
                <b>{ko ? event.title.ko : (event.title.en ?? event.title.ko)}</b>
                {source && <small>{source.form} · {ko ? '제출' : 'filed'} {source.filed}</small>}
                {ref?.quote && <blockquote>{ref.quote}</blockquote>}
                {ref?.url && <a href={ref.url} target="_blank" rel="noopener noreferrer">{ko ? '공시 원문' : 'Filing'} ↗</a>}
              </div></li>;
            })}</ol>
          </>}

          {selection?.kind === 'gate' && <>
            <div className="ac-drawer-kicker">{ko ? '1998 관문' : '1998 gate'}</div>
            <h2>{ko ? '터미널로 들어가기' : 'Enter through the terminal'}</h2>
            <p className="lw-copy">{ko ? '같은 명령 엔진이 웹 터미널, SSH, 텔넷에 같은 화면을 보냅니다. GO 2026을 치면 다시 이 세계로 나옵니다.' : 'One command engine sends the same screen to the web terminal, SSH and telnet. Type GO 2026 to come back to this world.'}</p>
            <pre className="lw-crt">{'ssh -p 1998 guest@<host>\nATLAS> GO DAEWOO\nATLAS> LINEAGE #6\nATLAS> GO 2026'}</pre>
            <div className="ac-actions">{onTerminal && <button onClick={() => onTerminal('GO MAIN')}>{ko ? '1998 터미널 열기' : 'Open the 1998 terminal'} ▸</button>}</div>
          </>}
        </aside>}
      </div>

      <footer className="ac-foot">
        <span>{ko ? `이름은 기록이 있는 곳에만 붙입니다. ATLAS ${ATLAS_GROUP_COUNT}개 기업집단 가운데 대우의 조각이 확인된 ${world.districts.length}곳만 이름과 불빛이 있습니다. 크기·높이·위치는 규모가 아닙니다.` : `Names appear only where there is a record: of the ${ATLAS_GROUP_COUNT} ATLAS groups, only the ${world.districts.length} holding a Daewoo piece have a name and a light. Size, height and position are not scale.`}</span>
        <span>{ko ? `사건 ${model.events.length}건 · 출처 ${model.sourceCount}건 · ${model.lastVerified} 기준` : `${model.events.length} events · ${model.sourceCount} sources · as of ${model.lastVerified}`}</span>
      </footer>
    </div>
  );
}
