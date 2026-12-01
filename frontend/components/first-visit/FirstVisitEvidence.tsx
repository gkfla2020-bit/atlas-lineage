'use client';

import type { Lang } from '@/lib/types';
import type { FirstVisitEvent, FirstVisitTrace } from '@/lib/world3d/first-visit';

interface Props {
  lang: Lang;
  trace: FirstVisitTrace;
  event: FirstVisitEvent;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onBack: () => void;
  onWorld: () => void;
}

const COPY = {
  en: {
    kicker: '20–60 seconds · event and evidence',
    title: 'What changed, and how do we know?',
    relation: 'What relation?',
    when: 'When?',
    evidence: 'How do we know?',
    certainty: 'How far does the record go?',
    sources: (n: number) => `${n} linked ${n === 1 ? 'source' : 'sources'}`,
    noExcerpt: 'This source has no public excerpt. Its title, date and link remain available.',
    open: 'Open in the microfilm reader',
    back: 'Back to the path',
    world: 'Place it in the whole world',
    gap: 'Where no accepted source supports a successor, the archive draws no line and records a gap.',
  },
  ko: {
    kicker: '20—60초 · 사건과 증거',
    title: '무엇이 바뀌었고, 어떻게 아나요?',
    relation: '무슨 관계인가',
    when: '언제인가',
    evidence: '어떻게 아나',
    certainty: '어디까지 확실한가',
    sources: (n: number) => `연결된 출처 ${n}건`,
    noExcerpt: '공개 발췌가 없는 출처입니다. 제목·날짜·링크만 표시합니다.',
    open: '마이크로필름 판독기로 열기',
    back: '경로로 돌아가기',
    world: '전체 세계에서 보기',
    gap: '인정 출처가 후계 관계를 말하지 않으면 선을 긋지 않고 기록 공백으로 남깁니다.',
  },
} as const;

export default function FirstVisitEvidence({ lang, trace, event, onFilm, onBack, onWorld }: Props) {
  const c = lang === 'ko' ? COPY.ko : COPY.en;
  const source = event.sources[0] ?? null;
  return (
    <section className="fv-screen fv-evidence" aria-labelledby="fv-evidence-title">
      <p className="fv-kicker">{c.kicker}</p>
      <h1 id="fv-evidence-title">{c.title}</h1>
      <div className="fv-evidence-grid">
        <article className="fv-proof">
          <p className="fv-event-tag">{event.date} · {event.relation}</p>
          <h2>{event.title}</h2>
          {source?.excerpt ? <blockquote>“{source.excerpt}”</blockquote> : <p className="fv-no-excerpt">{c.noExcerpt}</p>}
          {source && (
            <p className="fv-citation">
              {source.publisher} · {source.publishedAt}<br />
              {source.title}
            </p>
          )}
          <div className="fv-actions">
            {source && <button type="button" className="fv-primary" onClick={() => onFilm(event.eventId, 0)}>{c.open}</button>}
            <button type="button" className="fv-secondary" onClick={onBack}>{c.back}</button>
            <button type="button" className="fv-secondary" onClick={onWorld}>{c.world}</button>
          </div>
        </article>
        <aside className="fv-contract" aria-label={lang === 'ko' ? '이 관계의 근거' : 'Evidence for this relationship'}>
          <dl>
            <div><dt>{c.relation}</dt><dd>{event.relation}</dd></div>
            <div><dt>{c.when}</dt><dd>{event.date}</dd></div>
            <div><dt>{c.evidence}</dt><dd>{c.sources(event.sources.length)}</dd></div>
            <div><dt>{c.certainty}</dt><dd>{trace.stateLabel} · {trace.recordDate}</dd></div>
          </dl>
          <p>{c.gap}</p>
        </aside>
      </div>
    </section>
  );
}
