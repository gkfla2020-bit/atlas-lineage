'use client';

import type { Lang } from '@/lib/types';
import { affiliateById, daewoo, eventById, eventNo, L, publisherLabel } from '@/lib/archive/load';
import { stateAt, TRANSITION_LABEL } from '@/lib/mock/lineage-state';
import { ownerColor } from './LineageGraph';

interface Props {
  id: string;
  year: number;
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onSelect: (id: string) => void;
}

export default function CompanyPanel({ id, year, lang, onFilm, onSelect }: Props) {
  const ko = lang === 'ko';

  if (id === 'hub') {
    return (
      <div className="panel">
        <div className="panel-kicker">{ko ? '기업집단' : 'Business group'}</div>
        <h2>{L(daewoo.name, lang)}</h2>
        <p className="muted">{L(daewoo.summary, lang)}</p>
        <p className="hint">{ko ? '그래프에서 계열사를 누르면 계보와 승계 법인이 보입니다.' : 'Click a company in the graph to see its lineage and successor.'}</p>
      </div>
    );
  }

  if (id.startsWith('own:')) {
    const key = id.slice(4);
    const members = daewoo.affiliates.filter((a) => stateAt(a, year).owner?.key === key);
    const name = members[0] ? stateAt(members[0], year).owner!.name : null;
    return (
      <div className="panel">
        <div className="panel-kicker">{ko ? `${year}년 소유·관리 주체` : `Owner or controller in ${year}`}</div>
        <h2 style={{ borderLeft: `6px solid ${ownerColor(key)}`, paddingLeft: 10 }}>{name ? L(name, lang) : key}</h2>
        <ul className="member-list">
          {members.map((a) => (
            <li key={a.id}>
              <button onClick={() => onSelect(a.id)}>
                {L(stateAt(a, year).name, lang)} <span className="muted">({L(a.name, lang)})</span> ▸
              </button>
            </li>
          ))}
        </ul>
        {key === 'unknown' && (
          <p className="hint">{ko ? '이 시점의 소유 관계를 뒷받침하는 기사를 아직 찾지 못했습니다. 추측으로 채우지 않습니다.' : 'No verified article states who owned these companies at this point. The archive does not guess.'}</p>
        )}
      </div>
    );
  }

  const a = affiliateById.get(id);
  if (!a) return null;
  const st = stateAt(a, year);
  const s = a.successor;
  const gaps = daewoo.gaps.filter((g) => g.affiliateId === a.id);

  return (
    <div className="panel">
      <div className="panel-kicker">
        {ko ? '1998년 이름' : '1998 name'} · {L(a.name, lang)}
        {a.workout1999 && <span className="tag-wo">{ko ? '1999 워크아웃' : '1999 workout'}</span>}
      </div>
      <h2>{L(st.name, lang)}</h2>
      <div className="at-year">
        <span className="at-y">{year}</span>
        {st.formed ? (
          st.owner ? (
            <span>
              {ko ? '소유·관리: ' : 'Owner/controller: '}
              <b style={{ color: ownerColor(st.owner.key) }}>{L(st.owner.name, lang)}</b>
              {st.owner.since && <span className="muted"> · {ko ? '' : 'since '}{st.owner.sinceQualifier === 'by' ? '≤' : ''}{st.owner.since}{ko ? '부터' : ''}</span>}
            </span>
          ) : (
            <span className="muted">{st.last ? `${L(TRANSITION_LABEL[st.last.type], lang)} · ${st.last.date}` : ''}</span>
          )
        ) : (
          <span className="muted">{ko ? '아직 모회사 소속 부문' : 'Still a division of its parent'}</span>
        )}
      </div>

      {s ? (
        <div className={`succ-card ${s.current ? '' : 'stale'}`}>
          <div className="succ-top">
            <span className="succ-k">{s.current ? (ko ? '현재 승계 법인' : 'Current successor') : ko ? '마지막 확인 상태' : 'Last verified state'}</span>
            <span className="succ-asof">{ko ? `${s.asOf} 기준` : `as of ${s.asOf}`}</span>
          </div>
          <div className="succ-name">{L(s.name, lang)}</div>
          {s.group && <div className="succ-group">{L(s.group, lang)}</div>}
          <ul className="succ-ev">
            {s.evidence.map((ev, i) => (
              <li key={i}>
                <a href={ev.url} target="_blank" rel="noopener noreferrer">
                  {ev.publishedAt} · {ev.title} ↗
                </a>
                <small>{publisherLabel(ev, lang)}</small>
              </li>
            ))}
          </ul>
          {!s.current && <p className="pending-line">{ko ? '그 이후 상태: 확인 중' : 'Status after that: being verified'}</p>}
          {s.atlasUrl ? (
            <a className="btn-atlas" href={s.atlasUrl} target="_blank" rel="noopener noreferrer">
              View on Sedaily ATLAS ↗ <small>{s.atlasGroupId}</small>
            </a>
          ) : (
            <span className="btn-atlas disabled">View on Sedaily ATLAS · {ko ? '연결할 그룹 페이지 확인 중' : 'group page being verified'}</span>
          )}
        </div>
      ) : (
        <div className="succ-card pending">
          <div className="succ-k">{ko ? '승계 법인' : 'Successor'}</div>
          <div className="succ-name">{ko ? '확인 중' : 'Being verified'}</div>
          <p className="muted">{ko ? '확인된 기사가 생기기 전에는 비워 둡니다.' : 'Left empty until a verified article says it.'}</p>
          <span className="btn-atlas disabled">View on Sedaily ATLAS · {ko ? '대상 없음' : 'no target yet'}</span>
        </div>
      )}

      <h3>{ko ? '계보' : 'Lineage'}</h3>
      <ol className="chain">
        {a.transitions.map((t) => {
          const e = eventById.get(t.eventId);
          const future = Number(t.date.slice(0, 4)) > year;
          return (
            <li key={t.id} className={future ? 'future' : ''}>
              <button onClick={() => onFilm(t.eventId)} title={ko ? '마이크로필름으로 출처 보기' : 'View source on microfilm'}>
                <span className="ch-date">
                  {t.dateQualifier === 'by' ? '≤' : ''}
                  {t.date}
                </span>
                <span className={`ch-type gchip chip-${t.type}`}>{L(TRANSITION_LABEL[t.type], lang)}</span>
                <span className="ch-title">{e ? L(e.title, lang) : ''}</span>
                <span className="ch-film">#{eventNo.get(t.eventId)} ▸</span>
              </button>
            </li>
          );
        })}
      </ol>

      {gaps.length > 0 && (
        <>
          <h3>{ko ? '확인 중인 항목' : 'Being verified'}</h3>
          <ul className="gaps compact">
            {gaps.map((g) => (
              <li key={g.id}>
                <span className="badge-pending">{ko ? '확인 중' : 'Being verified'}</span> {L(g.subject, lang)}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
