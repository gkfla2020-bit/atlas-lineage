'use client';

import { secLabel } from '@/lib/archive/sec-label';
import { useEffect, useRef } from 'react';
import type { Lang } from '@/lib/types';
import { eventById, L, publisherLabel, bylineLabel } from '@/lib/archive/load';
import { usCorpus } from '@/lib/archive/global';
import { COMPARE_KR_EVENT_ID, COMPARE_US_DOC_ID, COMPARE_US_EVENT_ID } from '@/lib/terminal/compare';

/**
 * 원문 대조 화면(시안 source-compare v1).
 * 같은 질문(기업이 무너질 때 무슨 일이 있었나)에 대한 두 1차 자료를 나란히 보여준다.
 * 왼쪽: 미국 SEC 공시(Enron Chapter 11), 오른쪽: 서울경제 당시 기사(대우 12개 계열사 워크아웃).
 * 두 칸 모두 아카이브에 이미 검증되어 있는 인용문만 쓰며, 새로 쓴 문장은 없다.
 */
// 터미널의 COMPARE 명령과 같은 두 기록(lib/terminal/compare.ts).
const KR_EVENT_ID = COMPARE_KR_EVENT_ID;
const US_DOC_ID = COMPARE_US_DOC_ID;
const US_EVENT_ID = COMPARE_US_EVENT_ID;

interface Props {
  lang: Lang;
  onClose: () => void;
}

export default function SourceCompare({ lang, onClose }: Props) {
  const ko = lang === 'ko';
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // 캡처 단계에서 받아야 터미널이 Escape를 삼키지 않는다.
    const k = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', k, true);
    closeBtn.current?.focus();
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);

  const krEvent = eventById.get(KR_EVENT_ID);
  const krSource = krEvent?.sourceArticle;
  const usDoc = usCorpus.sources.find((s) => s.doc_id === US_DOC_ID);
  const usEvent = usCorpus.companies.flatMap((c) => c.events).find((e) => e.id === US_EVENT_ID);
  if (!krEvent || !krSource || !usDoc || !usEvent) return null;

  const usQuote = usDoc.quote ?? '';
  const krQuote = krSource.excerpt ?? '';
  const n = (t: string) => Array.from(t).length;

  return (
    <div className="film-backdrop retro" onClick={onClose} role="dialog" aria-modal aria-label="Source comparison">
      <div className="cmp" onClick={(ev) => ev.stopPropagation()}>
        <div className="film-head">
          <span className="film-title">{ko ? '원문 대조' : 'SOURCE COMPARISON'}</span>
          <span className="film-reel">{ko ? '두 번의 붕괴, 두 개의 1차 자료' : 'Two collapses, two primary sources'}</span>
          <button ref={closeBtn} className="film-close" onClick={onClose} aria-label={ko ? '닫기' : 'Close'}>
            ✕ <small>Esc</small>
          </button>
        </div>

        <div className="cmp-grid">
          <article className="cmp-card" lang="en">
            <div className="cmp-badge cmp-badge-us">{ko ? '미국 SEC 공시' : 'U.S. SEC FILING'}</div>
            <div className="cmp-event">
              {usEvent.date} · {ko ? usEvent.title.ko : (usEvent.title.en ?? usEvent.title.ko)}
            </div>
            <h2 className="cmp-title">{usDoc.publisher}</h2>
            <dl className="cmp-meta">
              <div>
                <dt>{ko ? '공시' : 'Filing'}</dt>
                <dd>{secLabel(usDoc, lang)}</dd>
              </div>
            </dl>
            <blockquote className="cmp-quote">
              “{usQuote}”
              <footer>
                {ko ? `원문 인용 · ${n(usQuote)}자 (200자 이내)` : `Verbatim quote · ${n(usQuote)} characters (max 200)`}
              </footer>
            </blockquote>
            {usDoc.url && (
              <a className="btn-original" href={usDoc.url} target="_blank" rel="noopener noreferrer">
                {ko ? 'SEC EDGAR에서 열기 ↗' : 'Open on SEC EDGAR ↗'}
              </a>
            )}
          </article>

          <div className="cmp-mid" aria-hidden>
            ×
          </div>

          <article className="cmp-card">
            <div className="cmp-badge cmp-badge-kr">{ko ? '서울경제 당시 기사' : 'SEOUL ECONOMIC DAILY · CONTEMPORARY'}</div>
            <div className="cmp-event">
              {krEvent.date} · {L(krEvent.title, lang)}
            </div>
            <h2 className="cmp-title">{krSource.title}</h2>
            <dl className="cmp-meta">
              <div>
                <dt>{ko ? '기자' : 'Reporter'}</dt>
                <dd>{bylineLabel(krSource, lang)}</dd>
              </div>
              <div>
                <dt>{ko ? '입력일' : 'Input date'}</dt>
                <dd>{krSource.publishedAt}</dd>
              </div>
              <div>
                <dt>{ko ? '매체' : 'Publisher'}</dt>
                <dd>{publisherLabel(krSource, lang)}</dd>
              </div>
            </dl>
            <blockquote className="cmp-quote">
              “{krQuote}”
              <footer>
                {ko ? `본문 발췌 · ${n(krQuote)}자 (200자 이내)` : `Verbatim excerpt · ${n(krQuote)} characters (max 200) · Korean original`}
              </footer>
            </blockquote>
            <a className="btn-original" href={krSource.url} target="_blank" rel="noopener noreferrer">
              {ko ? '원문 기사 열기 ↗' : 'Open original article ↗'}
            </a>
          </article>
        </div>

        <div className="cmp-foot">
          {ko
            ? '두 칸의 인용문은 원문 그대로이며, 아카이브가 확인한 것만 보여줍니다. 확인하지 못한 연결은 만들지 않습니다.'
            : 'Both quotes are verbatim. The archive shows only what it has verified, and it does not invent the links it could not.'}
        </div>
      </div>
    </div>
  );
}
