'use client';

import type { Lang } from '@/lib/types';
import type { FirstVisitEvent, FirstVisitTrace } from '@/lib/world3d/first-visit';

interface Props {
  lang: Lang;
  trace: FirstVisitTrace;
  onEvent: (event: FirstVisitEvent) => void;
  onWorld: () => void;
  onReset: () => void;
}

const COPY = {
  en: {
    kicker: '5–20 seconds · one path',
    dek: 'A path from the name you know today back through its recorded events.',
    eventSource: (n: number) => `${n} ${n === 1 ? 'source' : 'sources'}`,
    evidence: 'Open event and evidence',
    world: 'Place it in the whole world',
    reset: 'Find another company',
    retrospective: 'Later article',
  },
  ko: {
    kicker: '5—20초 · 한 줄 계보',
    dek: '현재 이름에서 기록된 사건을 따라 과거로 내려가는 경로입니다.',
    eventSource: (n: number) => `출처 ${n}건`,
    evidence: '사건과 근거 보기',
    world: '전체 세계에서 보기',
    reset: '다른 회사 찾기',
    retrospective: '회고 기사',
  },
} as const;

export default function FirstVisitTracePath({ lang, trace, onEvent, onWorld, onReset }: Props) {
  const c = lang === 'ko' ? COPY.ko : COPY.en;
  return (
    <section className="fv-screen fv-path" aria-labelledby="fv-path-title">
      <p className="fv-kicker">{c.kicker}</p>
      <header className="fv-path-head">
        <div>
          <h1 id="fv-path-title">{trace.currentName}</h1>
          {trace.formerName !== trace.currentName && <p className="fv-name-path"><span>{trace.formerName}</span><b aria-hidden="true">→</b><strong>{trace.currentName}</strong></p>}
          <p>{c.dek}</p>
        </div>
        <span className={`fv-state fv-state-${trace.state}`}>{trace.stateLabel} · {trace.recordDate}</span>
      </header>

      <ol className="fv-lineage" aria-label={lang === 'ko' ? `${trace.currentName}의 핵심 사건` : `Key events for ${trace.currentName}`}>
        {trace.keyEvents.map((event, index) => (
          <li key={event.eventId}>
            {index > 0 && <span className="fv-arrow" aria-hidden="true">→</span>}
            <button type="button" className="fv-entity" onClick={() => onEvent(event)}>
              <small>{event.date} · {event.relation}</small>
              <strong>{event.title}</strong>
              <span>
                {event.sources[0]?.retrospective ? `${c.retrospective} · ` : ''}
                {c.eventSource(event.sources.length)}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="fv-actions">
        <button type="button" className="fv-primary" onClick={() => onEvent(trace.keyEvents.at(-1)!)}>{c.evidence}</button>
        <button type="button" className="fv-secondary" onClick={onWorld}>{c.world}</button>
        <button type="button" className="fv-secondary" onClick={onReset}>{c.reset}</button>
      </div>
    </section>
  );
}
