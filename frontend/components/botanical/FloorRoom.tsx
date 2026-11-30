'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Lang } from '@/lib/types';
import type { Room } from '@/lib/botanical/room';
import { EVENT_KIND_LABEL, eventKind } from './BotanicalCanvas';
import './floor-room.css';

interface Props {
  lang: Lang;
  room: Room;
  /** All floors of this building, oldest first: [eventId, date]. */
  floors: { id: string; date: string }[];
  company: string;
  crumbs: { label: string; onClick?: () => void }[];
  nameOf: (key: string) => string;
  onFloor: (eventId: string) => void;
  onDoor: (companyKey: string) => void;
  onExit: () => void;
  onFilm: (eventId: string, sourceIndex?: number) => void;
}

// Isometric room geometry (flat colours only; see design study v8).
const O = { x: 560, y: 470 }, W = 430, D = 300, H = 330, R = 0.5;
const P = (u: number, v: number, z: number): [number, number] => [O.x + (u - v), O.y + (u + v) * R - z];
const pts = (list: [number, number, number][]) => 'M' + list.map(([u, v, z]) => P(u, v, z).join(' ')).join('L') + 'Z';

export default function FloorRoom({ lang, room, floors, company, crumbs, nameOf, onFloor, onDoor, onExit, onFilm }: Props) {
  const ko = lang === 'ko';
  const [deskIndex, setDeskIndex] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { setDeskIndex(0); }, [room.event.id]);
  // Keep the keyboard inside the room after a floor change or a door (the button that was clicked may be gone).
  useEffect(() => {
    const el = ref.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [room.event.id, company]);
  const desk = room.documents[Math.min(deskIndex, room.documents.length - 1)];
  // Two drawers fit the cabinet; every source is also listed beside the room.
  const drawers = room.documents.map((d, i) => ({ d, i })).filter(({ i }) => i !== deskIndex).slice(0, 2);
  const doors = room.doors.slice(0, 3);
  const extraDoors = room.doors.slice(3);
  const title = ko ? room.event.title.ko : (room.event.title.en ?? room.event.title.ko);
  const kind = EVENT_KIND_LABEL[eventKind(room.event.type)][ko ? 'ko' : 'en'];
  const current = floors.findIndex((f) => f.id === room.event.id);
  const step = (delta: number) => { const next = floors[current + delta]; if (next) onFloor(next.id); };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') { event.preventDefault(); onExit(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); step(1); }
    if (event.key === 'ArrowDown') { event.preventDefault(); step(-1); }
  };
  const wc = P(135, 0, 200);
  const act = (fn: () => void) => ({ role: 'button' as const, tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });

  return (
    <div className="floor-room" ref={ref} tabIndex={-1} onKeyDown={onKey} aria-label={ko ? `${company} ${room.floor}층 안. 위아래 화살표로 층 이동, Esc로 건물 밖으로.` : `Inside ${company}, floor ${room.floor}. Up and down arrows change floors, Esc leaves the building.`}>
      <nav className="fr-crumbs" aria-label={ko ? '현재 위치' : 'Where you are'}>
        {crumbs.map((c, i) => <span key={i}>{c.onClick ? <button type="button" onClick={c.onClick}>{c.label}</button> : <b>{c.label}</b>}{i < crumbs.length - 1 && <i aria-hidden>›</i>}</span>)}
      </nav>
      <div className="fr-head">
        <h2>{title}</h2>
        <p>{company} · {room.floor}{ko ? '층' : ` / ${room.floors}`} · {room.event.date} · {kind} · {ko ? `이 층의 출처 ${room.documents.length}건` : `${room.documents.length} sources on this floor`}{room.doors.length ? (ko ? ` · 같은 기록의 회사 ${room.doors.length}곳` : ` · ${room.doors.length} companies in the same record`) : ''}</p>
        <button type="button" className="fr-exit" onClick={onExit}>{ko ? '건물 밖으로' : 'Leave the building'} (Esc)</button>
      </div>

      <div className="fr-grid">
        <ol className="fr-elevator" aria-label={ko ? '엘리베이터: 층 = 기록된 사건' : 'Elevator: floor = recorded event'}>
          {[...floors].reverse().map((f) => {
            const n = floors.indexOf(f) + 1;
            const on = f.id === room.event.id;
            return <li key={f.id}><button type="button" className={on ? 'on' : ''} aria-current={on ? 'true' : undefined} onClick={() => onFloor(f.id)}><b>{n}</b>{f.date}</button></li>;
          })}
          <li className="fr-hint">{ko ? '▲▼ 화살표로 층 이동' : '▲▼ arrows change floors'}</li>
        </ol>

        <svg className="fr-svg" viewBox="230 110 800 740" role="img" aria-label={ko ? `${room.event.date} 층의 방: 책상의 신문, 서류함, 같은 기록의 회사로 가는 문` : `The room of ${room.event.date}: the paper on the desk, the cabinet, doors to companies in the same record`}>
          <path d={pts([[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]])} className="floor" />
          <path d={pts([[0, 0, 0], [0, 0, H], [W, 0, H], [W, 0, 0]])} className="wall-back" />
          <path d={pts([[0, 0, 0], [0, 0, H], [0, D, H], [0, D, 0]])} className="wall-left" />
          {[1, 2, 3, 4, 5].map((k) => <path key={k} className="seam" d={`M${P((k * W) / 6, 0, 0).join(' ')}L${P((k * W) / 6, D, 0).join(' ')}`} />)}
          <path d={pts([[40, 0, 120], [40, 0, 280], [230, 0, 280], [230, 0, 120]])} className="window" />
          <text x={wc[0]} y={wc[1] - 4} textAnchor="middle" className="window-date" transform={`skewY(26.565) translate(0 ${-wc[0] * Math.tan((26.565 * Math.PI) / 180)})`}>{room.event.date}</text>

          {/* desk and the paper of the day */}
          <g className="desk" {...act(() => setDeskIndex(deskIndex))} aria-label={desk ? `${desk.doc.title}` : ''}>
            <path d={pts([[150, 120, 70], [330, 120, 70], [330, 210, 70], [150, 210, 70]])} className="top" />
            <path d={pts([[150, 210, 0], [150, 210, 70], [330, 210, 70], [330, 210, 0]])} className="front" />
            <path d={pts([[330, 120, 0], [330, 120, 70], [330, 210, 70], [330, 210, 0]])} className="side" />
            <path d={pts([[175, 135, 71], [300, 140, 71], [300, 195, 71], [175, 190, 71]])} className="paper" />
            {[0, 1, 2, 3].map((k) => <path key={k} className="lines" d={`M${P(185, 148 + k * 10, 71.5).join(' ')}L${P(290, 150 + k * 10, 71.5).join(' ')}`} />)}
            <path className="headline" d={`M${P(185, 146, 71.5).join(' ')}L${P(260, 148, 71.5).join(' ')}`} />
          </g>
          {(() => { const c = P(240, 165, 150); return <text x={c[0]} y={c[1]} textAnchor="middle" className="label">{ko ? '책상 · 그날의 기사' : 'Desk · the article'}</text>; })()}

          {/* cabinet: the other sources of this floor */}
          <path d={pts([[0, 40, 0], [0, 40, 150], [0, 140, 150], [0, 140, 0]])} className="cab-l" />
          <path d={pts([[0, 40, 150], [40, 40, 150], [40, 140, 150], [0, 140, 150]])} className="cab-t" />
          <path d={pts([[40, 40, 0], [40, 40, 150], [40, 140, 150], [40, 140, 0]])} className="cab-f" />
          {drawers.map(({ d, i }, k) => {
            const z = 100 - k * 46;
            const c = P(40, 90, z + 25);
            return <g key={d.doc.doc_id} className="drawer" {...act(() => setDeskIndex(i))} aria-label={`${d.doc.publisher} ${d.doc.published_at} · ${d.doc.title}`}>
              <path d={pts([[40, 52, z + 8], [40, 52, z + 40], [40, 128, z + 40], [40, 128, z + 8]])} />
              <text x={c[0] + 6} y={c[1] + 4}>{d.doc.publisher.replace(' (서울경제 게재)', '')} {d.doc.published_at}</text>
            </g>;
          })}
          {(() => { const c = P(20, 90, 190); return <text x={c[0]} y={c[1]} textAnchor="middle" className="label">{drawers.length ? (ko ? '서류함 · 다른 출처' : 'Cabinet · other sources') : (ko ? '서류함 · 이 층의 출처는 하나' : 'Cabinet · one source on this floor')}</text>; })()}

          {/* doors: companies named by the same record */}
          {doors.map((key, k) => {
            const u = 320 + k * 90 > W ? W - 10 : 320 + k * 90;
            const c = P(u - 25, 0, 205);
            return <g key={key} className="door" {...act(() => onDoor(key))} aria-label={ko ? `${nameOf(key)} 건물의 같은 기록으로` : `To ${nameOf(key)}, same record`}>
              <path d={pts([[u - 50, 0, 0], [u - 50, 0, 190], [u, 0, 190], [u, 0, 0]])} />
              <text x={c[0]} y={c[1]} textAnchor="middle">{nameOf(key)} →</text>
            </g>;
          })}
        </svg>

        <article className="fr-read" aria-live="polite">
          {desk ? <>
            <div className="fr-mast">{desk.doc.doc_id.startsWith('sec-') ? 'SEC EDGAR' : desk.doc.doc_id.startsWith('en-') ? 'Seoul Economic Daily' : '서울경제'}</div>
            <div className="fr-dateline"><span>{desk.doc.published_at}</span><span>{desk.doc.publisher}{desk.doc.byline ? ` · ${desk.doc.byline}` : ''}</span></div>
            <h3 lang={desk.doc.lang}>{desk.doc.title}</h3>
            {desk.quotes.length > 0 ? desk.quotes.map((q, i) => <figure key={i}><blockquote lang={desk.doc.lang}>{i === 0 ? <mark>{q}</mark> : q}</blockquote><figcaption>{ko ? `발췌 ${[...q].length}자 · 원문 그대로` : `Excerpt · ${[...q].length} characters · verbatim`}</figcaption></figure>)
              : <p className="fr-noquote">{ko ? '이 매체의 기사는 제목·날짜·링크만 보여 줍니다.' : 'For this outlet we show the title, date and link only.'}</p>}
            <div className="fr-links">
              {desk.doc.url && <a href={desk.doc.url} target="_blank" rel="noopener noreferrer">{ko ? '원문 페이지' : 'Original page'} ↗</a>}
              <button type="button" onClick={() => onFilm(room.event.id, desk.refIndex)}>{ko ? '마이크로필름으로 보기' : 'Open on the microfilm viewer'}</button>
            </div>
          </> : <p className="fr-noquote">{ko ? '이 층에는 열 수 있는 출처가 없습니다.' : 'No source on this floor can be opened.'}</p>}
          {room.documents.length > 1 && <section className="fr-more"><h4>{ko ? '서류함 · 이 층의 출처' : 'Cabinet · sources on this floor'}</h4><ul>{room.documents.map((d, i) => <li key={d.doc.doc_id}><button type="button" className={i === deskIndex ? 'on' : ''} onClick={() => setDeskIndex(i)}>{d.doc.title}<small>{d.doc.publisher} · {d.doc.published_at}</small></button></li>)}</ul></section>}
          {room.doors.length > 0 && <section className="fr-more"><h4>{ko ? '같은 기록의 회사 · 문으로 이동' : 'Same record · walk through the door'}</h4><ul className="fr-doors">{[...doors, ...extraDoors].map((key) => <li key={key}><button type="button" onClick={() => onDoor(key)}>{nameOf(key)} →</button></li>)}</ul></section>}
        </article>
      </div>
    </div>
  );
}
