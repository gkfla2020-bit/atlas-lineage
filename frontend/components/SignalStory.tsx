'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { affiliateById, bylineLabel, L, publisherLabel } from '@/lib/archive/load';
import { buildBranches, isActive, short, stageEvent, STAGES as ALL_STAGES } from '@/lib/story/model';
import type { SignalTransitionSnapshot } from './botanical/SignalBotanicalTransition';

/** Act 2 ends in 2023, before today: the lines disperse but the names are not revealed. Today's names belong to the 2026 arrival (act 3). */
const STAGES = ALL_STAGES.filter((s) => s.year !== '2026');

/**
 * 신호 화면(시안 signal v1).
 * 1998 대우라는 하나의 전화선이 계열사별로 갈라져 오늘까지 이어지는 모습을 보여준다.
 * 선의 상태는 아카이브 기록 그대로다:
 *   live  = 2026년에 법인이 있다고 확인됨(맥동)
 *   last  = 마지막으로 확인된 이름만 있음(약하게)
 *   ended = 청산으로 끝남(끊김 표시)
 *   gap   = 후계 기록 없음(점선, 지어낸 연결선 없음)
 */
const SOUND_KEY = 'atlas.sound';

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
  /** 터미널에서 명령을 실행하고 이 창을 닫는다(예: LINEAGE #6, STORY 1999) */
  onRun: (cmd: string) => void;
  /** 2026 Botanical 화면을 열고 이 창을 닫는다. */
  onModern: (snapshot: SignalTransitionSnapshot) => void;
  /** 터미널에서 이어진 회사 맥락. 전환 중 같은 선을 강조한다. */
  initialCompanyKey?: string | null;
}

export default function SignalStory({ lang, onClose, onRun, onModern, initialCompanyKey }: Props) {
  const ko = lang === 'ko';
  // The switchboard has room for longer names than the default 24 characters; the narrow list truncates with CSS.
  const branches = useMemo(() => buildBranches(lang, undefined, 40), [lang]);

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
  const mapRef = useRef<SVGSVGElement>(null);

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

  // Switchboard geometry: one row per affiliate, lines run the full width so the names can be large.
  const ROW = 24;
  const TOP = 28;
  const rowY = (i: number) => TOP + i * ROW;
  const mapW = 760;
  const mapH = rowY(Math.max(branches.length - 1, 0)) + 14;
  const midY = Math.round((rowY(0) + rowY(Math.max(branches.length - 1, 0))) / 2);
  const SRC_W = 120;
  const FORK_X = 168;
  const END_X = 720;
  const goModern = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onModern(transitionSnapshot());
  };
  const transitionSnapshot = (): SignalTransitionSnapshot => {
    const svg = mapRef.current;
    const source = svg?.querySelector<SVGRectElement>('.sg-src')?.getBoundingClientRect();
    const fallbackRoot = { x: window.innerWidth * 0.2, y: window.innerHeight * 0.5 };
    const root = source && source.width > 0 ? { x: source.right, y: source.top + source.height / 2 } : fallbackRoot;
    const paths = svg ? [...svg.querySelectorAll<SVGPathElement>('.sg-branch .sg-line.base')] : [];
    const points = branches.map((branch, index) => {
      const path = paths[index];
      const matrix = path?.getScreenCTM();
      if (!path || !matrix || path.getTotalLength() <= 0) return { key: branch.key, state: branch.state, x: root.x + 360, y: root.y - 240 + index * 28 };
      const point = path.getPointAtLength(path.getTotalLength());
      const screen = new DOMPoint(point.x, point.y).matrixTransform(matrix);
      return { key: branch.key, state: branch.state, x: screen.x, y: screen.y };
    });
    return { root, points };
  };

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
                {i === STAGES.length - 1 && <><span className="sg-dash" aria-hidden>----&gt;</span><span className="sg-stage-end" aria-hidden>2026</span></>}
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
            <svg ref={mapRef} viewBox={`0 0 ${mapW} ${mapH}`} className={`sg-svg ${phase}`} role="img" aria-label={ko ? '대우 1998에서 갈라지는 신호' : 'Signals branching from Daewoo 1998'}>
              <rect x="0" y={midY - 32} width={SRC_W} height="64" className="sg-src" />
              <text x={SRC_W / 2} y={midY - 5} textAnchor="middle" className="sg-src-t">DAEWOO</text>
              <text x={SRC_W / 2} y={midY + 18} textAnchor="middle" className="sg-src-t">1998</text>
              <path d={`M${SRC_W},${midY} H${FORK_X}`} className={`sg-line trunk ${phase !== 'ring' ? 'on' : ''}`} pathLength={1} />
              {branches.map((b, i) => {
                const y = rowY(i);
                const active = isActive(b, st.year);
                const d = `M${FORK_X},${midY} V${y} H${END_X}`;
                return (
                  <g
                    key={b.key}
                    className={`sg-branch ${initialCompanyKey === b.key ? 'selected-context' : ''} ${active ? '' : 'dim'} ${phase === 'live' ? 'click' : ''}`}
                    style={{ ['--i' as string]: i }}
                    role={phase === 'live' ? 'button' : undefined}
                    tabIndex={phase === 'live' ? 0 : undefined}
                    aria-label={phase === 'live' ? b.from : undefined}
                    onClick={(e) => {
                      if (phase !== 'live') return;
                      e.stopPropagation();
                      onRun(`LINEAGE ${b.ref}`);
                    }}
                    onKeyDown={(e) => {
                      if (phase === 'live' && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onRun(`LINEAGE ${b.ref}`);
                      }
                    }}
                  >
                    <rect x={FORK_X + 2} y={y - ROW + 4} width={END_X - FORK_X + 14} height={ROW} className="sg-hit" />
                    <path d={d} className="sg-line base" pathLength={1} />
                    <text x={FORK_X + 10} y={y - 6} className="sg-from">{b.from}</text>
                    <circle cx={END_X + 7} cy={y} r="3" className="sg-q" />
                  </g>
                );
              })}
            </svg>
            {/* 좁은 화면: 지도 대신 계열사별 목록(1998 이름 → 오늘 이름). 누르면 그 계열사의 계보로 이동 */}
            <ul className="sg-list" aria-label={ko ? '계열사별 신호' : 'Signals by affiliate'}>
              {branches.map((b) => (
                <li key={b.key} className={`sg-li ${isActive(b, st.year) ? '' : 'dim'}`}>
                  <button type="button" disabled={phase !== 'live'} onClick={(e) => { e.stopPropagation(); onRun(`LINEAGE ${b.ref}`); }}>
                    <span className="sg-li-from">{b.from}</span>
                    <span className="sg-li-arrow" aria-hidden>{'--->'}</span>
                    <span className="sg-li-to">…</span>
                  </button>
                </li>
              ))}
            </ul>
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
              <div className="sg-aff">
                {ev && ev.affiliateIds.length > 0
                  ? ev.affiliateIds
                      .slice(0, 5)
                      .map((id) => short((ko ? affiliateById.get(id)?.name.ko : affiliateById.get(id)?.name.en) ?? id, 64))
                      .join(' · ') + (ev.affiliateIds.length > 5 ? ` +${ev.affiliateIds.length - 5}` : '')
                  : ko ? '특정 회사가 아닌 그룹 전체에 관한 사건' : 'About the group as a whole, not one company'}
              </div>
            </section>
            <section className="sg-box">
              <h3>[3. {ko ? '다음' : 'NEXT'}]</h3>
              <p className="sg-next-copy">{ko ? '이 선들은 지금 어디에 있을까. 이름이 있는 곳도, 비어 있는 자리도 있습니다.' : 'Where is each of these lines today? Some have a name. Some are empty seats.'}</p>
              <button type="button" className="sg-go" disabled={phase !== 'live'} onClick={goModern}>
                {ko ? '2026 지금 ▸' : '2026 NOW ▸'}
              </button>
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
        <div className="sg-actions">
          <span className="sg-hint">{ko ? '선을 누르면 그 계열사의 계보와 출처로 이동' : 'Click a line to open that company’s lineage and sources'}</span>
          {Number(st.year) <= 2000 && (
            <button type="button" className="film-close" disabled={phase !== 'live'} onClick={(e) => { e.stopPropagation(); onRun(`STORY ${st.year}`); }}>
              {ko ? `${st.year} 해체 화면 ▸` : `${st.year} breakup screen ▸`}
            </button>
          )}
        </div>
        <div className="sg-keys">← → {ko ? '연도' : 'Year'} · Esc {ko ? '닫기' : 'Close'}</div>
      </div>
    </div>
  );
}
