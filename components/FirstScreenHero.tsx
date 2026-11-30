'use client';

import { useState } from 'react';
import type { Lang } from '@/lib/types';
import SourceCompare from './SourceCompare';
import { TRACE_AFFILIATE, tracePath } from '@/lib/archive/trace-path';
import { articleLabel, articlesFor } from '@/lib/archive/en-articles';
import { L } from '@/lib/archive/load';

interface Props {
  lang: Lang;
  /** 터미널 접속이 끝나기 전에는 눌러도 동작하지 않는다. */
  ready: boolean;
  onTrace: () => void;
  /** "Dial 1998": 신호 화면을 연다(앱 수준에서 관리) */
  onDial: () => void;
  /** 질문 카드 열기 */
  onCase: () => void;
  /** 사건의 원문 출처(마이크로필름)를 연다 */
  onFilm: (eventId: string) => void;
}

/**
 * 첫 화면 상단 띠(시안 first-screen v1).
 * 낯선 방문자가 로그인·설명 없이 한 번의 클릭으로 체험을 시작하게 한다. 버튼은 공개 데이터로 답하는 LINEAGE Daewoo International(→ POSCO International)을 실행한다.
 * 사건 표기는 데이터에 있는 사건 그대로: Enron Chapter 11(2001-12-02), 대우 계열사 워크아웃(1999-08-26).
 */
export default function FirstScreenHero({ lang, ready, onTrace, onDial, onCase, onFilm }: Props) {
  const ko = lang === 'ko';
  const [compare, setCompare] = useState(false);
  const [traced, setTraced] = useState(false);
  const path = traced ? tracePath(lang) : null;
  return (
    <div className="hero1" role="region" aria-label={ko ? '소개' : 'Intro'}>
      <div className="hero1-copy">
        <h1 className="hero1-title">{ko ? <><span className="sent">1999년, 끝났다고들 했다.</span> <span className="sent">그 조각들은 지금 어디에?</span></> : <><span className="sent">In 1999 it was said to be over.</span> <span className="sent">Where did its pieces go?</span></>}</h1>
        <div className="hero1-cases">
          <span className="hero1-case">{ko ? '엔론 · 챕터 11, 2001' : 'Enron · Chapter 11, 2001'}</span>
          <span className="hero1-case">{ko ? '대우 계열사 · 채권단 워크아웃, 1999' : 'Daewoo affiliates · creditor workout, 1999'}</span>
        </div>
        <div className="hero1-by">{ko ? '서울경제신문(1960년 창간)에서 만들었습니다.' : 'Built at Seoul Economic Daily, founded in 1960.'}</div>
      </div>
      <div className="hero1-cta">
        <div className="hero1-actions">
          <button type="button" className="hero1-link" onClick={onCase}>
            {ko ? '옛 조선소는 지금?' : 'Who owns the shipyard?'}
          </button>
          <button type="button" className="hero1-link" onClick={onDial}>
            {ko ? '1998 전화 걸기' : 'Dial 1998'}
          </button>
          <button type="button" className="hero1-link" onClick={() => setCompare(true)}>
            {ko ? '원문 나란히 보기' : 'Compare the sources'}
          </button>
          <button type="button" className="hero1-btn" disabled={!ready} onClick={() => { setTraced(true); onTrace(); }}>
            {ko ? '대우 추적하기' : 'Trace Daewoo'} <span aria-hidden>▸</span>
          </button>
        </div>
        <div className="hero1-note">
          {ko ? '클릭 한 번. 모든 줄에 출처 기사가 붙습니다. 2026과 같은 기록을 1998의 방식으로 읽습니다.' : 'One click. Every line cites its source. The same record as 2026, read the way 1998 would.'}
        </div>
      </div>
      {path && (
        <ol className="hero1-path" aria-label={L(path.headline, lang)}>
          <li className="hero1-path-head" lang={ko ? 'ko' : 'en'}>{L(path.headline, lang)}</li>
          {path.steps.map((st) => (
            <li key={st.eventId} className="hero1-step">
              <span className="hero1-step-date">{st.date}</span> <span>{L(st.title, lang)}</span>{' '}
              <button type="button" className="hero1-src" onClick={() => onFilm(st.eventId)} title={st.sources.map((x) => `${x.publisher} ${x.publishedAt} · ${x.title}`).join('\n')}>
                {st.sources.map((x) => x.id).join(', ')} ▸ {ko ? '원문' : 'source'}
              </button>
            </li>
          ))}
          {articlesFor(TRACE_AFFILIATE, 2).map((a) => (
            <li key={a.url} className="hero1-step hero1-en">
              <span className="hero1-step-date">{a.publishedAt}</span> <span>{ko ? '서울경제 영문판' : 'Seoul Economic Daily English'}</span>{' '}
              <a className="hero1-src" href={a.url} target="_blank" rel="noreferrer">{articleLabel(a).replace(/^\/[a-z-]+\/\d{4}\/\d{2}\/\d{2}\//, '')} ↗</a>
            </li>
          ))}
          <li className="hero1-step hero1-en-note">{ko ? '영문판 기사는 공개 사이트맵에서 확인한 주소만. en.sedaily.com 연동: Planned integration' : 'English articles: addresses confirmed in the public sitemap only. en.sedaily.com: Planned integration'}</li>
        </ol>
      )}
      {compare && <SourceCompare lang={lang} onClose={() => setCompare(false)} />}
    </div>
  );
}
