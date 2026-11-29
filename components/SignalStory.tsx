'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { PublicRepo } from '@/lib/archive/repo';
import { summarizeAffiliate } from '@/lib/archive/summary';
import { affiliateById, bylineLabel, eventById, events, L, publisherLabel } from '@/lib/archive/load';

/**
 * 신호 화면(시안 signal v1).
 * 1998 대우라는 하나의 전화선이 계열사별로 갈라져 오늘까지 이어지는 모습을 보여준다.
 * 선의 상태는 아카이브 기록 그대로다:
 *   live  = 2026년에 법인이 있다고 확인됨(맥동)
 *   last  = 마지막으로 확인된 이름만 있음(약하게)
 *   ended = 청산으로 끝남(끊김 표시)
 *   gap   = 후계 기록 없음(점선, 지어낸 연결선 없음)
 */
type State = 'live' | 'last' | 'ended' | 'gap';
interface Branch {
  key: string;
  state: State;
  from: string;
  to: string;
  asOf: string | null;
  years: Set<string>;
}

const STAGES: { year: string; prefer: string | null }[] = [
  { year: '1998', prefer: 'evt-1998-peak' },
  { year: '1999', prefer: 'evt-1999-08-26-workout' },
  { year: '2000', prefer: 'evt-2000-04-group-dissolved' },
  { year: '2005', prefer: 'evt-2005-04-29-doosan-infracore' },
  { year: '2023', prefer: 'evt-2023-05-23-hanwha-ocean' },
  { year: '2026', prefer: null },
];
const ORDER: State[] = ['live', 'last', 'ended', 'gap'];
const SOUND_KEY = 'atlas.sound';

const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function buildBranches(lang: Lang): Branch[] {
  const out: Branch[] = [];
  for (const c of PublicRepo.companies()) {
    if (!c.affiliate) continue;
    const sum = summarizeAffiliate(c.affiliate, [], 0);
    const nowName = sum.now.name ? L(sum.now.name, lang) : null;
    let state: State = 'gap';
    if (sum.now.state === 'exists') state = 'live';
    else if (sum.now.state === 'gone') state = 'ended';
    else if (nowName) state = 'last';
    out.push({
      key: c.key,
      state,
      from: short(((lang === 'ko' ? c.name_ko : c.name_en) ?? c.name_en ?? c.name_ko ?? c.key).replace(/\s*\(.*\)\s*$/, ''), 24),
      to: nowName ?? '',
      asOf: sum.now.asOf,
      years: new Set(c.affiliate.transitions.map((t) => t.date.slice(0, 4))),
    });
  }
  return out.sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state));
}

function stageEvent(year: string, prefer: string | null) {
  if (prefer && eventById.get(prefer)) return eventById.get(prefer)!;
  const inYear = events.filter((e) => e.date.startsWith(year));
  return inYear.find((e) => e.key) ?? inYear[0] ?? null;
}

/** 합성음 벨소리. 외부 음원을 쓰지 않는다. */
function playRing(ctx: AudioContext) {
  const t0 = ctx.currentTime + 0.05;
  for (let burst = 0; burst < 2; burst++) {
    for (const f of [440, 480]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.value = f;
      const start = t0 + burst * 0.7;
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(0.05, start + 0.03);
      g.gain.setValueAtTime(0.05, start + 0.4);
      g.gain.linearRampToValueAtTime(0, start + 0.45);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    }
  }
}

interface Props {
  lang: Lang;
  onClose: () => void;
}

export default function SignalStory({ lang, onClose }: Props) {
  const ko = lang === 'ko';
  const branches = useMemo(() => buildBranches(lang), [lang]);
  const counts = useMemo(() => {
    const c: Record<State, number> = { live: 0, last: 0, ended: 0, gap: 0 };
    for (const b of branches) c[b.state]++;
    return c;
  }, [branches]);

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [phase, setPhase] = useState<'ring' | 'draw' | 'live'>(reduced ? 'live' : 'ring');
  const [stage, setStage] = useState(STAGES.length - 1);
  const [sound, setSound] = useState(() => {
    try {
      return window.localStorage.getItem(SOUND_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const audio = useRef<AudioContext | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  const skip = useCallback(() => setPhase('live'), []);

  useEffect(() => {
    if (phase !== 'ring') return;
    if (sound) {
      try {
        audio.current = new AudioContext();
        playRing(audio.current);
      } catch {
        /* 소리를 낼 수 없는 환경은 화면만 보여준다 */
      }
    }
    const t = window.setTimeout(() => setPhase('draw'), 1500);
    return () => window.clearTimeout(t);
  }, [phase, sound]);

  useEffect(() => {
    if (phase !== 'draw') return;
    const t = window.setTimeout(() => setPhase('live'), 1700);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );

  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        onClose();
      } else if (phase !== 'live') {
        skip();
      } else if (ev.key === 'ArrowRight') {
        setStage((s) => Math.min(STAGES.length - 1, s + 1));
      } else if (ev.key === 'ArrowLeft') {
        setStage((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', k, true);
    closeBtn.current?.focus();
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose, phase, skip]);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    try {
      window.localStorage.setItem(SOUND_KEY, next ? 'on' : 'off');
    } catch {
      /* 저장 불가 환경은 이번 방문만 */
    }
  };

  const st = STAGES[stage]!;
  const ev = stageEvent(st.year, st.prefer);
  const src = ev?.sourceArticle;
  const allActive = st.year === '1998' || st.year === '2026';

  const rowY = (i: number) => 38 + i * 28;
  const endX: Record<State, number> = { live: 560, last: 560, ended: 430, gap: 360 };

  return (
    <div className="film-backdrop retro" onClick={onClose} role="dialog" aria-modal aria-label="Signal view">
      <div className={`sg sgp-${phase}`} onClick={(e) => { e.stopPropagation(); if (phase !== 'live') skip(); }}>
        <div className="sg-top">
          <div className="sg-stages" role="tablist" aria-label={ko ? '연도' : 'Year'}>
            {STAGES.map((s, i) => (
              <span key={s.year} className="sg-stage-wrap">
                <button
                  type="button"
                  role="tab"
                  aria-selected={i === stage}
                  className={`sg-stage ${i === stage ? 'on' : ''}`}
                  disabled={phase !== 'live'}
                  onClick={(e) => { e.stopPropagation(); setStage(i); }}
                >
                  {i === stage ? `[>${s.year}<]` : `[${s.year}]`}
                </button>
                {i < STAGES.length - 1 && <span className="sg-dash" aria-hidden>----</span>}
              </span>
            ))}
          </div>
          <div className="sg-tools">
            <button type="button" className="film-close" onClick={(e) => { e.stopPropagation(); toggleSound(); }} aria-pressed={sound}>
              {ko ? '소리' : 'Sound'} {sound ? 'ON' : 'OFF'}
            </button>
            <button ref={closeBtn} className="film-close" onClick={onClose} aria-label={ko ? '닫기' : 'Close'}>
              ✕ <small>Esc</small>
            </button>
          </div>
        </div>

        <div className="sg-main">
          <div className="sg-map">
            {phase === 'ring' && (
              <div className="sg-ring" aria-live="polite">
                <svg viewBox="0 0 160 110" width="200" aria-hidden className="sg-handset">
                  <g transform="rotate(-24 80 60)">
                    <path d="M26 62 C 26 40, 134 40, 134 62" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" />
                    <path d="M16 58 h26 v26 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 z" fill="currentColor" />
                    <path d="M118 58 h26 v26 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 z" fill="currentColor" />
                  </g>
                  <path d="M6 22 q-6 12 0 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="sg-wave" />
                  <path d="M154 22 q6 12 0 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="sg-wave" />
                  <path d="M-4 14 q-10 20 0 40" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="sg-wave w2" />
                  <path d="M164 14 q10 20 0 40" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="sg-wave w2" />
                </svg>
                <div className="sg-ring-text">{ko ? '따르르르릉…' : 'RING … RING …'}</div>
                <small>{ko ? '아무 키나 누르면 건너뜁니다' : 'Press any key to skip'}</small>
              </div>
            )}
            <svg viewBox="0 0 1000 556" className={`sg-svg ${phase}`} role="img" aria-label={ko ? '대우 1998에서 갈라지는 신호' : 'Signals branching from Daewoo 1998'}>
              <rect x="14" y="248" width="136" height="64" className="sg-src" />
              <text x="82" y="274" textAnchor="middle" className="sg-src-t">DAEWOO</text>
              <text x="82" y="296" textAnchor="middle" className="sg-src-t sg-src-y">1998</text>
              <path d="M150,280 H210" className={`sg-line trunk ${phase !== 'ring' ? 'on' : ''}`} pathLength={1} />
              {branches.map((b, i) => {
                const y = rowY(i);
                const x2 = endX[b.state];
                const active = allActive || b.years.has(st.year);
                const d = `M210,280 V${y} H${x2}`;
                return (
                  <g key={b.key} className={`sg-branch ${b.state} ${active ? '' : 'dim'}`} style={{ ['--i' as string]: i }}>
                    <path d={d} className="sg-line base" pathLength={1} />
                    {(b.state === 'live' || b.state === 'last') && phase === 'live' && <path d={d} className="sg-line pulse" />}
                    <text x="218" y={y - 5} className="sg-from">{b.from}</text>
                    {b.state === 'ended' && (
                      <>
                        <text x={x2 + 2} y={y + 4} className="sg-x">×</text>
                        <text x={x2 + 16} y={y + 4} className="sg-to">{ko ? '청산 종료' : 'ended'} {b.asOf?.slice(0, 7)}</text>
                      </>
                    )}
                    {b.state === 'gap' && <text x={x2 + 10} y={y + 4} className="sg-to sg-gap">[GAP] {ko ? '검증된 후계 기록 없음' : 'no verified successor'}</text>}
                    {(b.state === 'live' || b.state === 'last') && (
                      <text x={x2 + 12} y={y + 4} className="sg-to">
                        {b.to}
                        <tspan className="sg-asof">
                          {' '}
                          {b.state === 'live' ? `· ${b.asOf?.slice(0, 7) ?? ''}` : `· ${ko ? '마지막 확인' : 'last verified'} ${b.asOf?.slice(0, 4) ?? ''}`}
                        </tspan>
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <aside className="sg-side">
            <section className="sg-box">
              <h3>[1. {ko ? '사건' : 'EVENT'}]</h3>
              {ev ? (
                <>
                  <div className="sg-date">{ev.date}</div>
                  <div className="sg-ev">{L(ev.title, lang)}</div>
                </>
              ) : (
                <div className="sg-ev">{ko ? '기록된 사건 없음' : 'No event recorded'}</div>
              )}
            </section>
            <section className="sg-box">
              <h3>[2. {ko ? '관련 계열사' : 'AFFILIATES'}]</h3>
              <div className="sg-list">
                {ev && ev.affiliateIds.length > 0
                  ? ev.affiliateIds
                      .slice(0, 5)
                      .map((id) => short((ko ? affiliateById.get(id)?.name.ko : affiliateById.get(id)?.name.en) ?? id, 30))
                      .join(' · ') + (ev.affiliateIds.length > 5 ? ` +${ev.affiliateIds.length - 5}` : '')
                  : ko ? '지정되지 않음' : 'Not specified'}
              </div>
            </section>
            <section className="sg-box">
              <h3>[3. {ko ? '신호 현황' : 'SIGNAL COUNTER'}]</h3>
              <ul className="sg-count">
                <li className="live"><b>{counts.live}</b> {ko ? '2026년에도 확인됨' : 'live in 2026 (verified)'}</li>
                <li className="last"><b>{counts.last}</b> {ko ? '마지막 확인 시점만 있음' : 'last verified earlier'}</li>
                <li className="ended"><b>{counts.ended}</b> {ko ? '청산으로 끝남' : 'ended (liquidated)'}</li>
                <li className="gap"><b>{counts.gap}</b> {ko ? '후계 기록 없음(빈칸)' : 'no record (gap)'}</li>
              </ul>
            </section>
          </aside>
        </div>

        <div className="sg-src-box">
          {src ? (
            <>
              <div className="sg-src-head">
                [{publisherLabel(src, lang)} {src.publishedAt}] <span>{bylineLabel(src, lang)}</span>
              </div>
              <div className="sg-src-title">{src.title}</div>
              {src.excerpt && <blockquote>“{src.excerpt}”</blockquote>}
              <a className="hero1-link" href={src.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                {ko ? '원문 기사 열기 ↗' : 'Open original article ↗'}
              </a>
            </>
          ) : (
            <div className="sg-src-title">{ko ? '이 단계에 연결된 기사 없음' : 'No article linked to this stage'}</div>
          )}
        </div>
        <div className="sg-keys">← → {ko ? '연도' : 'Year'} · Esc {ko ? '닫기' : 'Close'}</div>
      </div>
    </div>
  );
}
