'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { L, publisherLabel } from '@/lib/archive/load';
import { ask, type ArchivistAnswer } from '@/lib/archivist/compose';

interface Props {
  lang: Lang;
  onFilm: (eventId: string) => void;
}

const EXAMPLES = [
  { en: 'Where is Daewoo Shipbuilding now?', ko: '대우조선해양은 지금 어디에 있나요?' },
  { en: 'What happened on 26 August 1999?', ko: '1999년 8월 26일에 무슨 일이 있었나요?' },
  { en: 'What happened to Daewoo Corporation?', ko: '㈜대우는 어떻게 됐나요?' },
  { en: 'Where is Daewoo Telecom now?', ko: '대우통신은 지금 어디에 있나요?' },
];
const OUTSIDE = { en: "What is Hanwha Ocean's market value?", ko: '한화오션의 시가총액은 얼마인가요?' };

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
          ? '언어 모델도, 외부 지식도 쓰지 않습니다. 회사 이름과 연도를 찾아 아카이브 기록의 문장만 이어 붙이고, 모든 문장에 출처 기사를 답니다. 기록에 없으면 답하지 않고 이유를 말합니다.'
          : 'No language model, no outside knowledge. It finds the company or year in your question and strings together the archive\'s own sentences, each with its source article. If the records do not cover it, it says so and why.'}
      </div>
      <div className="qchips">
        {EXAMPLES.map((x, i) => (
          <button key={i} className={i === 3 ? 'gap' : undefined} onClick={() => run(L(x, lang))}>
            {L(x, lang)} {i === 3 && <small>{ko ? '(기록에 공백)' : '(a recorded gap)'}</small>}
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
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ko ? '계열사 이름이나 연도를 넣어 물어보세요 (예: 대우전자는 지금?)' : 'Name a company or a year (e.g. Where is Daewoo Electronics now?)'} maxLength={300} />
        <button type="submit">{ko ? '질문' : 'Ask'}</button>
      </form>

      {asked && ans && (
        <div className="answer" ref={answerRef}>
          <div className="q-bubble">{asked}</div>
          {!ans.matched ? (
            shown > 0 ? (
              <div className="a-bubble none">
                {ans.text}
                {ans.notes?.map((n, i) => (
                  <div key={i} className="a-note">{n}</div>
                ))}
              </div>
            ) : (
              <div className="a-bubble typing">···</div>
            )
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
              {shown >= ans.sentences.length && ans.notes && ans.notes.length > 0 && (
                <div className="a-note">{ans.notes.join(' ')}</div>
              )}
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
