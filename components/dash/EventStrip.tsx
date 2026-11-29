'use client';
/**
 * Selected company's story as one readable row under the graph: year, what changed, who/what.
 * Replaces the tiny edge labels (they collided where events were close in time).
 */
import type { Lang } from '@/lib/types';
import { L } from '@/lib/archive/load';
import type { Inspection } from '@/lib/graph/inspector';

interface Props {
  lang: Lang;
  data: Inspection | null;
  onFilm: (eventId: string) => void;
}

export default function EventStrip({ lang, data, onFilm }: Props) {
  const ko = lang === 'ko';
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
        {events.map((e) => (
          <li key={e.id} className={`${e.layer} ${e.verified ? '' : 'unv'} ${e.ownerChange ? 'own' : ''}`}>
            <span className="es-date num">{e.date.length > 7 ? e.date.slice(0, 7) : e.date}</span>
            <span className="es-dot" aria-hidden />
            <span className="es-title">{L(e.title, lang)}</span>
            {e.publicEventId ? (
              <button className="es-film" onClick={() => onFilm(e.publicEventId!)}>
                {ko ? '원문' : 'article'}
              </button>
            ) : (
              <em className="es-unv">{e.verified ? '' : ko ? '미확인' : 'unverified'}</em>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
