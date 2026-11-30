'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { PublicRepo } from '@/lib/archive/repo';
import { affiliateSteps, summarizeAffiliate } from '@/lib/archive/summary';
import { bylineLabel, eventById, L, publisherLabel } from '@/lib/archive/load';

/**
 * 질문 하나에 답하는 이야기 카드(시안 concepts C).
 * 질문: "대우조선해양의 옛 조선소는 지금 누구의 것인가?"
 * 답에 이르는 단계(1998 → 오늘)를 기록된 사건 순서대로 한 장씩 보여주고, 각 장은 서울경제 기사에 연결된다.
 * 내용은 전부 아카이브의 대우조선해양 계열사 기록에서 온다.
 */
interface Props {
  lang: Lang;
  onClose: () => void;
  /** 전체 신호 지도 열기 */
  onSignal: () => void;
  /** 터미널에서 명령 실행(예: READ <사건 ID>) */
  onRun: (cmd: string) => void;
}

const SHORT = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export default function CaseStory({ lang, onClose, onSignal, onRun }: Props) {
  const ko = lang === 'ko';
  const company = PublicRepo.findCompany('daewoo-shipbuilding').match;
  const aff = company?.affiliate;
  const closeBtn = useRef<HTMLButtonElement>(null);
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [shown, setShown] = useState(reduced ? 99 : 0);

  const steps = aff ? affiliateSteps(aff) : [];
  const summary = aff ? summarizeAffiliate(aff, [], 0) : null;
  const last = steps[steps.length - 1];
  const lastEvent = last ? eventById.get(last.tr.eventId) : undefined;
  const total = steps.length + 1;

  useEffect(() => {
    if (shown >= total) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), shown === 0 ? 500 : 650);
    return () => window.clearTimeout(id);
  }, [shown, total]);

  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        onClose();
      } else setShown(99);
    };
    window.addEventListener('keydown', k, true);
    closeBtn.current?.focus();
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);

  if (!aff || !summary) return null;
  const now = summary.now.name ? L(summary.now.name, lang) : '';

  return (
    <div className="film-backdrop retro" onClick={onClose} role="dialog" aria-modal aria-label="Case story">
      <div className="cs" onClick={(e) => { e.stopPropagation(); setShown(99); }}>
        <div className="cs-top">
          <span className="cs-tag">{ko ? '투자자의 질문' : 'AN INVESTOR\'S QUESTION'}</span>
          <button ref={closeBtn} className="film-close" onClick={onClose} aria-label={ko ? '닫기' : 'Close'}>
            ✕ <small>Esc</small>
          </button>
        </div>
        <h1 className="cs-q">{ko ? '대우조선해양의 옛 조선소는 지금 누구의 것인가?' : 'Who owns Daewoo\'s old shipyard today?'}</h1>

        <ol className="cs-steps">
          <li className={`cs-step ${shown >= 1 ? 'on' : ''}`}>
            <div className="cs-date">1998</div>
            <div className="cs-body">
              <b>{ko ? '대우그룹의 계열사' : 'An affiliate of the Daewoo Group'}</b>
              <span>{ko ? (company?.name_ko ?? '') : (company?.name_en ?? '')}</span>
            </div>
          </li>
          {steps.map((s, i) => {
            const ev = eventById.get(s.tr.eventId);
            const src = ev?.sourceArticle;
            // The same article can back several steps; show its excerpt once, and say when a source is a later report.
            const repeated = !!src && steps.slice(0, i).some((p) => eventById.get(p.tr.eventId)?.sourceArticle.id === src.id);
            return (
              <li key={s.tr.id} className={`cs-step ${shown >= i + 2 ? 'on' : ''} ${s.ownerChange ? 'owner' : ''}`}>
                <div className="cs-date">{s.tr.date}</div>
                <div className="cs-body">
                  <b>{ev ? L(ev.title, lang) : s.tr.type}</b>
                  {src && (
                    <span className="cs-src">
                      [{publisherLabel(src, lang)} {src.publishedAt}] {bylineLabel(src, lang)}
                      {src.kind === 'retrospective' && <em> · {ko ? '사후 보도' : 'later report'}</em>}
                    </span>
                  )}
                  {src?.excerpt && !repeated && <i>“{SHORT(src.excerpt, 110)}”</i>}
                  {repeated && <i>{ko ? '위와 같은 기사' : 'same article as above'}</i>}
                </div>
              </li>
            );
          })}
        </ol>

        <div className={`cs-answer ${shown >= total ? 'on' : ''}`}>
          <div className="cs-answer-k">{ko ? '지금(기록 기준)' : 'TODAY (AS RECORDED)'}</div>
          <div className="cs-answer-v">{now}</div>
          <div className="cs-answer-s">
            {ko ? `${summary.now.asOf?.slice(0, 7) ?? ''} 확인 · ${summary.ownerChanges}번 손바뀜 · 출처 ${summary.evidenceDocs.length}건` : `verified ${summary.now.asOf?.slice(0, 7) ?? ''} · ${summary.ownerChanges} owner changes · ${summary.evidenceDocs.length} sources`}
          </div>
        </div>

        <div className="cs-actions">
          {lastEvent && (
            <button type="button" className="film-close" onClick={(e) => { e.stopPropagation(); onRun(`READ ${lastEvent.id}`); }}>
              {ko ? '원문 기사 읽기 ▸' : 'Read the original article ▸'}
            </button>
          )}
          <button type="button" className="film-close" onClick={(e) => { e.stopPropagation(); onClose(); }}>
            {ko ? '터미널로 직접 묻기 ▸' : 'Ask the terminal yourself ▸'}
          </button>
          <button type="button" className="film-close" onClick={(e) => { e.stopPropagation(); onSignal(); }}>
            {ko ? '나머지 17곳 보기 ▸' : 'See the other 17 lines ▸'}
          </button>
        </div>
      </div>
    </div>
  );
}
