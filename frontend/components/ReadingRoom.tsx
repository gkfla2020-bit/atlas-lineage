'use client';

import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/types';
import { PublicRepo } from '@/lib/archive/repo';
import { loadFullText, type FullText } from '@/lib/archive/fulltext';
import { printableQuote, type Reading } from '@/lib/terminal/reading';

interface Props {
  lang: Lang;
  reading: Reading;
  onClose: () => void;
  /** Open the event in the large source viewer. */
  onFilm: (eventId: string) => void;
}

/** The reading room (terminal G3): the source a command called up, laid out like that day's paper. */
export default function ReadingRoom({ lang, reading, onClose, onFilm }: Props) {
  const ko = lang === 'ko';
  const doc = PublicRepo.source(reading.docId);
  const [full, setFull] = useState<FullText | null>(null);
  useEffect(() => {
    let live = true;
    setFull(null);
    void loadFullText(reading.docId).then((ft) => { if (live) setFull(ft); });
    return () => { live = false; };
  }, [reading.docId]);
  if (!doc) return null;
  const quote = printableQuote(doc);
  const sec = doc.doc_id.startsWith('sec-');
  const mast = sec ? 'SEC EDGAR' : doc.doc_id.startsWith('en-') ? 'SEOUL ECONOMIC DAILY' : '서울경제';
  return (
    <aside className="reading-room" aria-label={ko ? '열람실: 불러온 사료' : 'Reading room: the source you called up'}>
      <div className="rr-paper">
        <button type="button" className="rr-close" onClick={onClose} aria-label={ko ? '열람실 닫기' : 'Close the reading room'}>×</button>
        <div className="rr-mast">{mast}</div>
        <div className="rr-dateline"><span>{doc.published_at}</span><span>{doc.publisher}{doc.byline ? ` · ${doc.byline}` : ''}</span></div>
        <h2 className="rr-title" lang={doc.lang}>{doc.title}</h2>
        {quote && <p className="rr-quote" lang={doc.lang}><mark>{quote}</mark><span className="rr-count">{ko ? `발췌 ${[...quote].length}자 · 원문 그대로` : `Excerpt · ${[...quote].length} characters · verbatim`}</span></p>}
        {!quote && <p className="rr-note">{ko ? '이 매체의 기사는 제목·날짜·링크만 보여 줍니다.' : 'For this outlet we show the title, date and link only.'}</p>}
        {full && <div className="rr-body" lang={doc.lang}>{full.paragraphs.map((p, i) => <p key={i}>{p}</p>)}<small>{(ko ? full.rights.ko : full.rights.en)}</small></div>}
        <div className="rr-actions">
          {doc.url && <a href={doc.url} target="_blank" rel="noopener noreferrer">{sec ? (ko ? '공시 원문' : 'Filing') : (ko ? '원문 페이지' : 'Original page')} ↗</a>}
          {reading.eventId && <button type="button" onClick={() => onFilm(reading.eventId!)}>{ko ? '마이크로필름으로 크게 보기' : 'Open on the microfilm viewer'} ▸</button>}
        </div>
        <div className="rr-id">{doc.doc_id}</div>
      </div>
    </aside>
  );
}
