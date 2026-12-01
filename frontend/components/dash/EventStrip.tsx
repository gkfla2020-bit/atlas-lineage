'use client';
/**
 * Selected company's story as one readable row under the graph: year, what changed, who/what.
 * Replaces the tiny edge labels (they collided where events were close in time).
 */
import type { Lang } from '@/lib/types';
import { L } from '@/lib/archive/load';
import type { Inspection } from '@/lib/graph/inspector';

export interface StateGroup {
  state: 'live' | 'last' | 'ended' | 'gap';
  items: { key: string; from: string; to: string; asOf: string | null }[];
}

interface Props {
  lang: Lang;
  data: Inspection | null;
  onFilm: (eventId: string) => void;
  /** Shown when no company is selected: the companies in the chosen state, old name to today's name. */
  group?: StateGroup | null;
  onPick?: (key: string) => void;
  /** The event being checked; picking a row checks it in the evidence panel. */
  focusEventId?: string | null;
  onEvent?: (eventId: string) => void;
  /** The time bar's year: later events are marked as not yet happened. */
  year?: number;
}

const GROUP_TITLE = {
  live: { en: 'Still here: old name to today\'s name', ko: '아직 여기에: 옛 이름 → 지금 이름' },
  last: { en: 'Last known: the latest name we can cite', ko: '마지막 확인: 인용할 수 있는 마지막 이름' },
  ended: { en: 'Ended: wound up', ko: '끝남: 청산' },
  gap: { en: 'Empty seats: no record, left blank, never guessed', ko: '빈자리: 기록 없음, 지어내지 않고 비워 둠' },
} as const;

export default function EventStrip({ lang, data, onFilm, group, onPick, focusEventId, onEvent, year }: Props) {
  const ko = lang === 'ko';
  if (!data && group) {
    return (
      <div className="es es-group" aria-label={ko ? '선택한 상태의 회사' : 'Companies in the chosen state'}>
        <div className="es-head">
          <b>{ko ? GROUP_TITLE[group.state].ko : GROUP_TITLE[group.state].en}</b>
          <span>{group.items.length}</span>
        </div>
        <ul className="es-names">
          {group.items.map((i) => (
            <li key={i.key}>
              <button onClick={() => onPick?.(i.key)}>
                <span className="es-from">{i.from}</span>
                <span className="es-arrow" aria-hidden>{i.to ? '→' : '?'}</span>
                <span className="es-to">{i.to || (ko ? '기록 없음' : 'no record')}</span>
                {i.asOf && <em>{i.asOf.slice(0, 7)}</em>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="es es-empty">
        <b>{ko ? '회사를 하나 고르면 그 이야기가 여기에 한 줄로 나옵니다.' : 'Pick a company and its story reads here as one line.'}</b>
        <span>{ko ? '왼쪽 목록이나 그래프의 이름을 누르세요. 기록이 없는 부분은 비워 둡니다.' : 'Use the list or click a name in the graph. Where the archive has no record, it stays blank.'}</span>
      </div>
    );
  }
  const events = [...data.events].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="es" aria-label={ko ? '선택한 회사의 사건 순서' : 'Events of the selected company, in order'}>
      <div className="es-head">
        <b>{L(data.name, lang)}</b>
        <span>
          {ko ? '1998 → 2026' : '1998 → 2026'} · <em>{L(data.now, lang)}</em>
        </span>
      </div>
      <ol className="es-row">
        {events.map((e) => {
          const later = year !== undefined && Number(e.date.replace('<=', '').slice(0, 4)) > year;
          return (
          <li key={e.id} className={`${e.layer} ${e.verified ? '' : 'unv'} ${e.ownerChange ? 'own' : ''} ${focusEventId === e.id ? 'focus' : ''} ${later ? 'later' : ''}`}>
            <span className="es-date num">{e.date.length > 7 ? e.date.slice(0, 7) : e.date}</span>
            <span className="es-dot" aria-hidden />
            {onEvent ? (
              <button type="button" className="es-title es-pick" aria-pressed={focusEventId === e.id} onClick={() => onEvent(e.id)}>
                {L(e.title, lang)}
                {later && <small>{ko ? ` · ${year}년 이후` : ` · after ${year}`}</small>}
              </button>
            ) : (
              <span className="es-title">{L(e.title, lang)}</span>
            )}
            {e.publicEventId ? (
              <button className="es-film" onClick={() => onFilm(e.publicEventId!)}>
                {ko ? '원문' : 'article'}
              </button>
            ) : (
              <em className="es-unv">{e.verified ? '' : ko ? '미확인' : 'unverified'}</em>
            )}
          </li>
          );
        })}
      </ol>
    </div>
  );
}
