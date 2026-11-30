'use client';

import { useEffect as useFtEffect, useState as useFtState } from 'react';
import { loadFullText, type FullText } from '@/lib/archive/fulltext';
import { useEffect, useRef } from 'react';
import type { Lang } from '@/lib/types';
import { eventById, eventNo, L, publisherLabel, bylineLabel } from '@/lib/archive/load';

interface Props {
  eventId: string;
  sourceIndex: number;
  lang: Lang;
  retro: boolean;
  onSource: (i: number) => void;
  onClose: () => void;
}

export default function Microfilm({ eventId, sourceIndex, lang, retro, onSource, onClose }: Props) {
  const e = eventById.get(eventId);
  const ko = lang === 'ko';
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Capture phase: the terminal emulator would otherwise swallow Escape.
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
  if (!e) return null;
  const all = [e.sourceArticle, ...e.additionalSources];
  const s = all[Math.min(sourceIndex, all.length - 1)]!;
  const no = eventNo.get(e.id);
  const chars = s.excerpt ? Array.from(s.excerpt).length : 0;

  return (
    <div className={`film-backdrop ${retro ? 'retro' : ''}`} onClick={onClose} role="dialog" aria-modal aria-label="Microfilm viewer">
      <div className="film-reader" onClick={(ev) => ev.stopPropagation()}>
        <div className="film-head">
          <span className="film-title">{ko ? '마이크로필름 판독기' : 'MICROFILM READER'}</span>
          <span className="film-reel">
            REEL {e.date.slice(0, 7)} · FRAME #{String(no).padStart(2, '0')}
            {all.length > 1 ? ` · ${sourceIndex + 1}/${all.length}` : ''}
          </span>
          <button ref={closeBtn} className="film-close" onClick={onClose} aria-label={ko ? '닫기' : 'Close'}>
            ✕ <small>Esc</small>
          </button>
        </div>

        <div className="film-strip">
          <div className="sprockets top" aria-hidden />
          <div className="film-frame" key={`${eventId}-${sourceIndex}`}>
            <article className="paper">
              <div className="paper-mast">
                <span>{publisherLabel(s, lang)}</span>
                <span className={`kind kind-${s.kind}`}>
                  {s.kind === 'contemporary' ? (ko ? '당시 기사' : 'Contemporary') : ko ? '회고 기사' : 'Retrospective'}
                </span>
              </div>
              <h2 className="paper-headline">{s.title}</h2>
              <dl className="paper-meta">
                <div>
                  <dt>{ko ? '매체' : 'Publisher'}</dt>
                  <dd>{publisherLabel(s, lang)}</dd>
                </div>
                <div>
                  <dt>{ko ? '기자' : 'Reporter'}</dt>
                  <dd>{bylineLabel(s, lang)}</dd>
                </div>
                <div>
                  <dt>{ko ? '입력일' : 'Input date'}</dt>
                  <dd>{s.publishedAt}</dd>
                </div>
              </dl>
              {s.excerpt ? (
                <blockquote className="paper-excerpt">
                  “{s.excerpt}”
                  <footer>
                    {ko ? `본문 발췌 · ${chars}자 (200자 이내)` : `Verbatim excerpt · ${chars} characters (max 200)`}
                    {s.lang === 'ko' && !ko ? ' · Korean original' : ''}
                  </footer>
                </blockquote>
              ) : (
                <div className="paper-pending">
                  <strong>{ko ? '아카이브 요약' : 'Archive summary'}</strong>
                  {s.wireSummary && <p>{L(s.wireSummary, lang)}</p>}
                  <small>{ko ? '우리가 쓴 문장이며 기사 원문이 아닙니다. 원문은 아래 링크에서 확인하세요.' : 'Our own sentence, not article text. Read the original at the link below.'}</small>
                </div>
              )}
              {!s.wire && <FullTextBlock id={s.id} lang={lang} />}
              {s.editorNote && (
                <div className="paper-note">
                  <strong>{ko ? '편집자 주' : "Editor's note"}</strong> {L(s.editorNote, lang)}
                </div>
              )}
            </article>
          </div>
          <div className="sprockets bottom" aria-hidden />
        </div>

        <div className="film-foot">
          <div className="film-claim">
            <span className="claim-label">{ko ? '이 기사가 뒷받침하는 기록' : 'Archive record this supports'}</span>
            <strong>
              {e.date} · {L(e.title, lang)}
            </strong>
            <p>{L(e.summary, lang)}</p>
            {e.crossChecks && e.crossChecks.length > 0 && (
              <p className="cross">
                {ko ? '날짜 교차확인(인용 아님): ' : 'Date cross-checks (not cited): '}
                {e.crossChecks.map((c) => `${c.publisher} ${c.date}`).join(' · ')}
              </p>
            )}
          </div>
          <div className="film-actions">
            <a className="btn-original" href={s.url} target="_blank" rel="noopener noreferrer">
              {ko ? '원문 기사 열기 ↗' : 'Open original article ↗'}
            </a>
            {all.length > 1 && (
              <div className="film-nav">
                <button disabled={sourceIndex === 0} onClick={() => onSource(sourceIndex - 1)}>
                  ◀ {ko ? '이전 출처' : 'Prev source'}
                </button>
                <button disabled={sourceIndex >= all.length - 1} onClick={() => onSource(sourceIndex + 1)}>
                  {ko ? '다음 출처' : 'Next source'} ▶
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 기사 전문(결재: 앱에서만). 파일이 없으면 아무것도 그리지 않는다. 통신사 전재 기사는 부르지 않는다. */
function FullTextBlock({ id, lang }: { id: string; lang: Lang }) {
  const ko = lang === 'ko';
  const [ft, setFt] = useFtState<FullText | null>(null);
  // 2026-11-30: 기사 사용 허가 → 판독기는 전문을 펼친 채로 연다(접기 가능).
  const [open, setOpen] = useFtState(true);
  useFtEffect(() => {
    let live = true;
    setFt(null);
    setOpen(true);
    void loadFullText(id).then((x) => live && setFt(x));
    return () => {
      live = false;
    };
  }, [id]);
  if (!ft) return null;
  return (
    <section className="paper-full" aria-label={ko ? '기사 전문' : 'Full text'}>
      <button type="button" className="paper-full-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? (ko ? '전문 접기' : 'Hide full text') : ko ? `기사 전문 보기 · ${ft.chars}자` : `Read the full text · ${ft.chars} characters`}
      </button>
      {open && (
        <div className="paper-full-body" lang={ft.lang}>
          {ft.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <small>{ko ? ft.rights.ko : ft.rights.en} {ko ? `수집 ${ft.retrievedAt}` : `Retrieved ${ft.retrievedAt}`}</small>
        </div>
      )}
    </section>
  );
}
