'use client';

import type { Lang } from '@/lib/types';
import { DEMO_VIDEO_LENGTH, DEMO_VIDEO_URL } from '@/lib/demo';

interface Props {
  lang: Lang;
  /** 터미널 접속이 끝나기 전에는 눌러도 동작하지 않는다. */
  ready: boolean;
  onTrace: () => void;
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
export default function FirstScreenHero({ lang, ready, onTrace, onCase, onFilm }: Props) {
  const ko = lang === 'ko';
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
          <a className="hero1-demo" href={DEMO_VIDEO_URL} target="_blank" rel="noopener noreferrer">
            <span aria-hidden>▶</span> {ko ? `데모 영상 ${DEMO_VIDEO_LENGTH}` : `Demo · ${DEMO_VIDEO_LENGTH}`}
          </a>
          <button type="button" className="hero1-link" onClick={onCase}>
            {ko ? '옛 조선소는 지금?' : 'Who owns the shipyard?'}
          </button>
          <button type="button" className="hero1-btn" disabled={!ready} onClick={onTrace}>
            {ko ? '대우 추적하기' : 'Trace Daewoo'} <span aria-hidden>▸</span>
          </button>
        </div>
        <div className="hero1-note">
          {ko ? '클릭 한 번. 모든 줄에 출처 기사가 붙습니다. 2026과 같은 기록을 1998의 방식으로 읽습니다.' : 'One click. Every line cites its source. The same record as 2026, read the way 1998 would.'}
        </div>
        <div className="hero1-keys">
          {ko ? 'F키 없이도 됩니다 — 메뉴 번호 1–8을 입력하거나 화면 아래 키 줄을 클릭하세요.' : 'No function keys needed — type a menu number 1–8, or click a key on the screen’s last line.'}
        </div>
      </div>
    </div>
  );
}
