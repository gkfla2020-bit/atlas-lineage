'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { L, publisherLabel } from '@/lib/archive/load';
import { ask, PREPARED, type ArchivistAnswer } from '@/lib/mock/archivist';

interface Props {
  lang: Lang;
  onFilm: (eventId: string) => void;
}

const OUTSIDE = { en: "What is Daewoo's share price today?", ko: '대우의 오늘 주가는 얼마인가요?' };

export default function ArchivistPanel({ lang, onFilm }: Props) {
  const ko = lang === 'ko';
  const [q, setQ] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const [ans, setAns] = useState<ArchivistAnswer | null>(null);
  const [shown, setShown] = useState(0);
  const answerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    answerRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [asked]);

  const run = (question: string) => {
    const a = ask(question, lang);
    setAsked(question);
    setAns(a);
    setShown(0);
    setQ('');
  };

  // Reveal the answer sentence by sentence, like a streamed reply.
  useEffect(() => {
    if (!ans) return;
    const total = ans.matched ? ans.sentences.length : 1;
    if (shown >= total) return;
    const t = window.setTimeout(() => setShown((n) => n + 1), shown === 0 ? 450 : 650);
    return () => window.clearTimeout(t);
  }, [ans, shown]);

  return (
    <div className="panel archivist">
      <div className="demo-note">
        {ko
          ? '시연: 실제 AI 모델 없이 미리 만든 답변입니다. 모든 문장은 아카이브 기록과 출처 기사로만 구성됩니다.'
          : 'Demo: prepared answers, no live AI model. Every sentence comes from an archive record and cites its article.'}
      </div>
      <div className="qchips">
        {PREPARED.map((p) => (
          <button key={p.id} onClick={() => run(L(p.question, lang))}>
            {L(p.question, lang)}
          </button>
        ))}
        <button className="outside" onClick={() => run(L(OUTSIDE, lang))}>
          {L(OUTSIDE, lang)} <small>{ko ? '(아카이브 밖)' : '(outside the archive)'}</small>
        </button>
      </div>
      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) run(q.trim());
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ko ? '대우 계열사에 대해 물어보세요' : 'Ask about a Daewoo company'} maxLength={300} />
        <button type="submit">{ko ? '질문' : 'Ask'}</button>
      </form>

      {asked && ans && (
        <div className="answer" ref={answerRef}>
          <div className="q-bubble">{asked}</div>
          {!ans.matched ? (
            shown > 0 ? <div className="a-bubble none">{ans.text}</div> : <div className="a-bubble typing">···</div>
          ) : (
            <>
              <div className="a-bubble">
                {ans.sentences.slice(0, shown).map((s, i) => (
                  <span key={i} className="sent">
                    {s.text}
                    <button className="cite" onClick={() => onFilm(s.eventId)} title={s.source.title}>
                      [{i + 1}{s.dateBasis.length ? '*' : ''}]
                    </button>{' '}
                    {s.editorNote && (
                      <span className="ed-note">
                        <b>{ko ? '* 편집자 주' : "* Editor's note"}</b> {s.editorNote}
                      </span>
                    )}
                  </span>
                ))}
                {shown < ans.sentences.length && <span className="typing">···</span>}
              </div>
              {shown >= ans.sentences.length && (
                <ol className="cites">
                  {ans.sentences.map((s, i) => (
                    <li key={i}>
                      <span className="cn">[{i + 1}]</span>
                      <span className="cd">{s.source.publishedAt}</span>
                      <a href={s.source.url} target="_blank" rel="noopener noreferrer">
                        {s.source.title} ↗
                      </a>
                      <small>{publisherLabel(s.source, lang)}</small>
                      <button onClick={() => onFilm(s.eventId)}>{ko ? '마이크로필름' : 'Microfilm'} ▸</button>
                      {s.dateBasis.length > 0 && (
                        <div className="date-basis">
                          <span>
                            {ko
                              ? `[${i + 1}*] 날짜 근거 · 교차 확인 기록 (서울경제 기사 아님)`
                              : `[${i + 1}*] Date basis · cross-checks (not Seoul Economic Daily sources)`}
                          </span>
                          {s.dateBasis.map((c) => (
                            <a key={c.url} href={c.url} target="_blank" rel="noopener noreferrer">
                              {c.publisher} · {c.date} · {c.title} ↗
                            </a>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
