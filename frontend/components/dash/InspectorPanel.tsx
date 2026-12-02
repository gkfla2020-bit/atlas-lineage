'use client';
/**
 * 오른쪽 인스펙터: 요약(손바뀜·햇수·결과·근거 사료) → [법인]/[사업] 사건 → 1차 사료 카드.
 * 숫자는 터미널 WHOIS와 같은 함수(lib/graph/inspector.ts → companySummary)에서 온다.
 */
import { chronicleFor } from '@/lib/archive/chronicle';
import { eventById, publisherIn } from '@/lib/archive/load';
import { PublicRepo } from '@/lib/archive/repo';
import { EN_INDEX, EN_PLANNED, articleLabel, articlesFor, countFor } from '@/lib/archive/en-articles';
import { secLabel } from '@/lib/archive/sec-label';
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import type { SourceDoc } from '@/lib/archive/archive-types';
import type { Inspection } from '@/lib/graph/inspector';
import ArchivistPanel from '../ArchivistPanel';

type Tab = 'evidence' | 'archivist' | 'gaps';

interface Props {
  initialTab?: Tab;
  lang: Lang;
  data: Inspection | null;
  gapsAll: { id: string; text: string; country: 'KR' | 'US' }[];
  privateUnverified: number;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  /** The event being checked (picked here, on the graph or in the event list): its sources come first. */
  focusEventId?: string | null;
  onFocusEvent?: (eventId: string | null) => void;
  /** The time bar's year: events after it are marked, not hidden. */
  year?: number;
}

const yearOfDate = (d: string) => Number(d.replace('<=', '').slice(0, 4));

const L = (x: { en: string; ko: string }, lang: Lang) => (lang === 'ko' ? x.ko : x.en);

function status(s: SourceDoc, ko: boolean) {
  if (s.access !== 'opened') return { cls: 'st-unv', text: ko ? `미확인 · ${s.access === 'no_url' ? 'URL 없음' : '열지 못함'}` : `unverified · ${s.access === 'no_url' ? 'no URL' : 'not opened'}` };
  if (!s.verified) return { cls: 'st-unv', text: ko ? '미확인' : 'unverified' };
  return { cls: 'st-ok', text: ko ? '열람 확인' : 'source opened' };
}

function SourceCard({ s, lang, focus }: { s: SourceDoc; lang: Lang; focus: boolean }) {
  const ko = lang === 'ko';
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focus) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [focus]);
  const st = status(s, ko);
  const sec = s as SourceDoc & { form?: string; accession?: string; period?: string };
  return (
    <article ref={ref} className={`src-card ${focus ? 'focus' : ''}`} id={`src-${s.doc_id}`}>
      <header>
        <span className="src-id">{s.doc_id}</span>
        <span className={`src-st ${st.cls}`}>{st.text}</span>
      </header>
      <h4>{s.title}</h4>
      <dl>
        <dt>{ko ? '발행' : 'Publisher'}</dt>
        <dd>{[publisherIn(s.publisher, ko ? 'ko' : 'en'), s.byline].filter(Boolean).join(' · ')}</dd>
        <dt>{ko ? '발행일' : 'Published'}</dt>
        <dd className="num">{sec.form ? secLabel(sec, lang) : s.published_at}</dd>
        <dt>{ko ? '열람일' : 'Retrieved'}</dt>
        <dd className="num">{s.retrieved_at ?? (ko ? '미기록' : 'not recorded')}</dd>
        {s.url && (
          <>
            <dt>URL</dt>
            <dd>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.url.replace(/^https?:\/\//, '')}
              </a>
            </dd>
          </>
        )}
      </dl>
      {s.quote ? <blockquote>“{s.quote}”</blockquote> : <p className="src-noq">{ko ? '발췌 없음' : 'No excerpt'}</p>}
      <footer className="num">
        {s.quote_hash && <span title={s.quote_hash}>{ko ? '발췌' : 'quote'} sha256 {s.quote_hash.slice(0, 10)}…</span>}
        <span title={s.source_hash ?? ''}>{s.source_hash
          ? `${ko ? '원문' : 'Page'}: sha256 ${s.source_hash.slice(0, 10)}…`
          : `${ko ? '원문' : 'Page'}: ${ko ? '수집 승인 대기' : 'pending approval'}`}</span>
      </footer>
    </article>
  );
}

/** Chip text for a source: publisher and date. The internal doc id stays in the tooltip. */
function docLabel(s: SourceDoc | undefined, fallback: string, ko: boolean): string {
  if (!s) return fallback;
  const pub = ko ? s.publisher : publisherIn(s.publisher, 'en').replace(/^Seoul Economic Daily \(English edition\)/, 'Sedaily English').replace(/^Seoul Economic Daily/, 'Sedaily');
  return `${pub} ${s.published_at}`.trim();
}

export default function InspectorPanel({ initialTab, lang, data, gapsAll, privateUnverified, onFilm, focusEventId = null, onFocusEvent, year }: Props) {
  const ko = lang === 'ko';
  const [tab, setTab] = useState<Tab>(initialTab ?? 'evidence');
  const [focusDoc, setFocusDoc] = useState<string | null>(null);
  /** The full source list is folded; a source chip opens it at that source. */
  const [allOpen, setAllOpen] = useState(false);
  useEffect(() => {
    setFocusDoc(null);
    setAllOpen(false);
  }, [data?.key]);
  const showDoc = (d: string) => {
    setFocusDoc(d);
    setAllOpen(true);
  };
  const focused = data && focusEventId ? data.events.find((e) => e.id === focusEventId) ?? null : null;
  // a new pick shows the evidence tab, where its sources are
  useEffect(() => {
    if (focusEventId) setTab('evidence');
  }, [focusEventId]);

  return (
    <aside className="insp" aria-label={ko ? '근거 인스펙터' : 'Evidence inspector'}>
      <div className="insp-tabs" role="tablist">
        {(['evidence', 'archivist', 'gaps'] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`${tab === t ? 'on' : ''} ${t === 'archivist' ? 'ask' : ''}`} onClick={() => setTab(t)}>
            {t === 'evidence' ? (ko ? '근거' : 'Evidence') : t === 'archivist' ? (ko ? '아카이브에 묻기' : 'Ask') : `${ko ? '미확인' : 'Gaps'} ${gapsAll.length + privateUnverified}`}
          </button>
        ))}
      </div>

      {tab === 'evidence' &&
        (data ? (
          <div className="insp-body">
            <div className="insp-head">
              <span className={`insp-flag ${data.country}`}>{data.country}</span>
              <div>
                <h3>{L(data.name, lang)}</h3>
                <p>{L(data.tag, lang)}</p>
              </div>
            </div>
            {/* The checked event first: what the record says, its sources, and what is missing. */}
            {focused ? (
              <section className={`insp-focus ${focused.layer}`} aria-label={ko ? '확인 중인 사건' : 'Event being checked'}>
                <header>
                  <span>{ko ? '확인 중인 사건' : 'Checking this event'}</span>
                  <button type="button" className="insp-focus-x" onClick={() => onFocusEvent?.(null)}>{ko ? '선택 해제' : 'Clear'}</button>
                </header>
                <p className="insp-focus-meta">
                  <span className="num">{focused.date}</span>
                  <span className={`pill pill-${focused.layer}`}>{focused.layer === 'entity' ? (ko ? '법인' : 'ENTITY') : ko ? '사업' : 'BUSINESS'}</span>
                  {focused.ownerChange && <span className="pill pill-owner">{ko ? '손바뀜' : 'owner'}</span>}
                  {year !== undefined && yearOfDate(focused.date) > year && <em>{ko ? `${year}년 이후의 일` : `after ${year}`}</em>}
                </p>
                <h4>{L(focused.title, lang)}</h4>
                {focused.verified ? (
                  <p className="insp-focus-st st-ok">
                    {ko ? `출처 ${focused.docs.length}건 · ` : `${focused.docs.length} ${focused.docs.length === 1 ? 'source' : 'sources'} · `}
                    {focused.review === 'approve' ? (ko ? '열람 확인·검수 완료' : 'opened and reviewed') : ko ? '열람 확인' : 'source opened'}
                  </p>
                ) : (
                  <p className="insp-focus-st st-unv">{ko ? '근거 미확인: 이 사건을 뒷받침하는 공개 출처를 아직 열지 못했습니다.' : 'Unverified: no public source for this event has been opened yet.'}</p>
                )}
                {focused.publicEventId && (
                  <button type="button" className="insp-focus-film" onClick={() => onFilm(focused.publicEventId!)}>{ko ? '마이크로필름으로 원문 읽기' : 'Read the original in the microfilm reader'} →</button>
                )}
                <div className="src-list">
                  {data.sources.filter((s) => focused.docs.includes(s.doc_id)).map((s) => (
                    <SourceCard key={s.doc_id} s={s} lang={lang} focus={false} />
                  ))}
                </div>
              </section>
            ) : (
              <p className="insp-hint">{ko ? '사건을 고르면 그 사건의 출처와 상태가 여기에 먼저 나옵니다. 그래프의 단계나 아래 목록에서 고르세요.' : "Pick an event, on the graph or in the list below, and its sources and status show here first."}</p>
            )}
            <div className="insp-kpis">
              <div>
                <b className="num">{data.summary.ownerChanges}</b>
                <span>{ko ? '손바뀜' : 'owner changes'}</span>
              </div>
              <div>
                <b className="num">{data.summary.years ?? '—'}</b>
                <span>{ko ? `햇수${data.summary.lastChangeYear ? ` (→${data.summary.lastChangeYear})` : ''}` : `years${data.summary.lastChangeYear ? ` (→${data.summary.lastChangeYear})` : ''}`}</span>
              </div>
              <div className={`fate-${data.summary.fate}`}>
                <b>{L(data.fate, lang)}</b>
                <span>{ko ? '결과(1998 법인)' : 'fate (1998 entity)'}</span>
              </div>
              <div>
                <b className="num">{data.summary.record.sources}</b>
                <span>{ko ? `근거 사료 · 사건 ${data.summary.record.events}건` : `sources · ${data.summary.record.events} events`}</span>
              </div>
            </div>
            <p className="insp-now">
              <span>2026</span> {L(data.now, lang)} · {ko ? `사건 법인 ${data.summary.layers.entity} / 사업 ${data.summary.layers.business}${data.summary.record.context ? ` / 변화 아님 ${data.summary.record.context}건` : ''}` : `${data.summary.layers.entity} entity ${data.summary.layers.entity === 1 ? 'event' : 'events'} / ${data.summary.layers.business} business ${data.summary.layers.business === 1 ? 'event' : 'events'}${data.summary.record.context ? ` / ${data.summary.record.context} not a change` : ''}`}
            </p>
            {/* the same definition for every company: folded, one tap away, so the events come up sooner */}
            <details className="insp-fold">
              <summary>{ko ? "'존속'과 '아직 여기에'의 차이" : "'Survives' vs 'Still here'"}</summary>
              <p className="insp-def">{ko ? "'존속'은 1998년의 그 법인이 같은 법인으로 남아 있다는 뜻입니다. '아직 여기에'는 2026년 기록이 있는 회사가 옛 이름이나 사업을 이어 간다는 뜻입니다(다른 법인일 수 있음)." : "'Survives' means the 1998 legal entity is still the same entity. 'Still here' means a company with a 2026 record carries the old name or business on (possibly as a different entity)."}</p>
            </details>
            {data.facts.map((f) => (
              <p key={f.label.en} className="insp-now insp-fact">
                <span>{L(f.label, lang)}</span> {L(f.value, lang)}
                <span className="ev-docs">
                  {f.docs.map((d) => (
                    <button key={d} className="doc-chip" onClick={() => showDoc(d)}>
                      {d}
                    </button>
                  ))}
                </span>
              </p>
            ))}
            {data.links.length > 0 && (
              <p className="insp-links">
                {data.links.map((l) => (
                  <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">
                    {l.label} ↗
                  </a>
                ))}
              </p>
            )}

            <h5>{ko ? '사건별 근거' : 'Sources by event'}</h5>
            <ol className="insp-events">
              {data.events.map((e) => (
                <li key={e.id} className={`${e.layer} ${e.verified ? '' : 'unv'} ${focusEventId === e.id ? 'focus' : ''} ${year !== undefined && yearOfDate(e.date) > year ? 'later' : ''}`}>
                  <span className="num ev-date">{e.date}</span>
                  <span className={`pill pill-${e.layer}`}>{e.layer === 'entity' ? (ko ? '법인' : 'ENTITY') : ko ? '사업' : 'BUSINESS'}</span>
                  {e.ownerChange && <span className="pill pill-owner">{ko ? '손바뀜' : 'owner'}</span>}
                  {e.origin === 'private' && <span className="pill pill-priv">{ko ? '리서치·로컬' : 'research·local'}</span>}
                  {e.review && (
                    <span className={`pill pill-rv-${e.review}`}>
                      {e.review === 'approve' ? (ko ? '검수 완료' : 'reviewed') : e.review === 'fix' ? (ko ? '수정 필요' : 'needs fix') : ko ? '기각' : 'rejected'}
                    </span>
                  )}
                  {onFocusEvent ? (
                    <button type="button" className="ev-title ev-pick" aria-pressed={focusEventId === e.id} onClick={() => onFocusEvent(e.id)}>{L(e.title, lang)}</button>
                  ) : (
                    <span className="ev-title">{L(e.title, lang)}</span>
                  )}
                  <span className="ev-docs">
                    {e.docs.map((d) => (
                      <button key={d} className="doc-chip" title={d} onClick={() => showDoc(d)}>
                        {docLabel(data.sources.find((s) => s.doc_id === d), d, ko)}
                      </button>
                    ))}
                    {!e.verified && <em>{ko ? '미확인' : 'unverified'}</em>}
                    {e.publicEventId && (
                      <button className="doc-chip film" onClick={() => onFilm(e.publicEventId!)}>
                        {ko ? '마이크로필름' : 'microfilm'}
                      </button>
                    )}
                  </span>
                  {e.note && <span className="ev-note">{e.note}</span>}
                </li>
              ))}
            </ol>
            {data.gaps.length > 0 && (
              <>
                <h5>{ko ? '빈칸(근거 부재)' : 'Gaps (no evidence)'}</h5>
                <ul className="insp-gaps">
                  {data.gaps.map((g, i) => (
                    <li key={i}>{typeof g === 'string' ? g : L(g, lang)}</li>
                  ))}
                </ul>
              </>
            )}
            {/* every source of the company, folded: the checked event's own sources are already above */}
            <details className="insp-all" open={allOpen} onToggle={(ev) => setAllOpen(ev.currentTarget.open)}>
              <summary>
                {ko ? '1차 사료 모두 보기' : 'All primary sources'} <span className="num">{data.sources.length}</span>
                {data.sources.length > data.summary.record.sources && (
                  <small className="insp-all-note">
                    {ko ? ` (사건이 인용한 ${data.summary.record.sources} + 지금 이름·1998 소속 근거 ${data.sources.length - data.summary.record.sources})` : ` (${data.summary.record.sources} cited by events + ${data.sources.length - data.summary.record.sources} for today's name and 1998 membership)`}
                  </small>
                )}
              </summary>
              <div className="src-list">
                {data.sources.map((s) => (
                  <SourceCard key={s.doc_id} s={s} lang={lang} focus={allOpen && focusDoc === s.doc_id} />
                ))}
              </div>
            </details>
            {(() => {
              // 서울경제 기사로 읽기(2026-11-30): 사건 순서대로, 누르면 판독기가 기사 전문을 펼친 채로 열린다.
              const ch = chronicleFor(PublicRepo.findCompany(data.key).match?.affiliate?.id ?? '__none__', lang);
              if (!ch || !ch.entries.length) return null;
              const film = (eid: string | null, sid: string) => {
                const ev = eid ? eventById.get(eid) : null;
                if (!ev) return;
                const i = [ev.sourceArticle, ...ev.additionalSources].findIndex((x) => x.id === sid);
                onFilm(ev.id, Math.max(0, i));
              };
              // folded like the full source list: the same articles already sit under their events above
              return (
                <details className="insp-all">
                  <summary>
                    {ko ? '서울경제 기사로 읽기' : 'Read it in Seoul Economic Daily articles'} <span className="num">{ch.entries.length}</span>
                  </summary>
                  <ol className="insp-chron">
                    {ch.entries.map((en) => (
                      <li key={en.sourceId}>
                        <button type="button" disabled={!en.eventId} onClick={() => film(en.eventId, en.sourceId)}>
                          <span className="num">{en.eventDate}</span> <b>{en.title}</b>
                          <small>{[en.publisher, en.byline, en.publishedAt].filter(Boolean).join(' · ')}{en.wire ? (ko ? ' · 연합, 요약만' : ' · Yonhap, summary only') : ''}</small>
                        </button>
                      </li>
                    ))}
                  </ol>
                </details>
              );
            })()}
            {(() => {
              const list = articlesFor(data.key, 5);
              if (!list.length) return null;
              return (
                <>
                  <h5>
                    {ko ? '서울경제 영문판 기사(공개 사이트맵)' : 'Seoul Economic Daily English (public sitemap)'} <span className="num">{countFor(data.key)}</span>
                  </h5>
                  <ul className="insp-en">
                    {list.map((a) => (
                      <li key={a.url}>
                        <span className="num">{a.publishedAt}</span>{' '}
                        <a href={a.url} target="_blank" rel="noreferrer">{articleLabel(a)} ↗</a>
                      </li>
                    ))}
                  </ul>
                  <p className="insp-en-note">{ko ? `사이트맵 확인 ${EN_INDEX.checkedAt}. 제목은 사이트맵에 있을 때만, 없으면 주소. ` : `Sitemap checked ${EN_INDEX.checkedAt}. Headline shown only when the sitemap has it, otherwise the address. `}{ko ? EN_PLANNED.ko : EN_PLANNED.en}</p>
                </>
              );
            })()}
          </div>
        ) : (
          <div className="insp-empty">
            <p>{ko ? '그래프에서 회사나 노드를 누르면 계보 경로와 근거가 여기에 나옵니다.' : 'Click a company or node in the graph to light up its lineage and see the evidence here.'}</p>
          </div>
        ))}

      {tab === 'archivist' && (
        <div className="insp-body insp-arch">
          <ArchivistPanel lang={lang} onFilm={onFilm} />
        </div>
      )}

      {tab === 'gaps' && (
        <div className="insp-body">
          <ul className="insp-gaps all">
            {gapsAll.map((g) => (
              <li key={g.id}>
                <span className={`insp-flag ${g.country}`}>{g.country}</span> {g.text}
              </li>
            ))}
            {privateUnverified > 0 && <li>{ko ? `비공개 리서치 미확인 사건 ${privateUnverified}건 (로컬 전용, 근거 출처를 열지 못함)` : `${privateUnverified} private research events unverified (local only)`}</li>}
          </ul>
        </div>
      )}
    </aside>
  );
}
