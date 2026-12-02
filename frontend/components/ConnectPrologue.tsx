'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { MODEM_CONNECT_DELAY_MS, MODEM_SOUND_END_MS } from '@/lib/terminal/modem';
import { playModem } from './modem-audio';
import { SOUND_KEY } from './DialRing';
import { isTouchOnly } from './touch';
import './connect-prologue.css';

/** 소리를 끈 방문자가 접속 줄을 기다리는 시간. */
const QUIET_MS = 500;
/** 아무것도 누르지 않으면 이 시간 뒤에 소리 없이 들어간다(브라우저는 누르기 전에는 소리를 막는다). */
const AUTO_ENTER_MS = 5000;
/** CONNECT가 뜬 뒤 파란 화면으로 머무는 시간, 그리고 사라지는 시간. */
const HOLD_MS = 350;
const FADE_MS = 250;

type Phase = 'wait' | 'dial' | 'connected' | 'leaving';

/**
 * 서막(시안, ?prologue=connect): 검은 화면에서 모뎀이 접속을 기다린다. 아무 키나 누르거나 누르면
 * 접속음이 나고(번호 1998), 끝에 CONNECT 2400이 뜬 뒤 화면이 파랗게 바뀌며 터미널로 넘어간다.
 * 브라우저는 키·클릭 없이는 소리를 막으므로 "누르는 순간"이 소리를 시작할 수 있는 유일한 자리다.
 * 접속음 중에 다시 누르면 건너뛴다. 아무것도 안 누르면 5초 뒤에 소리 없이 들어간다(문구를 읽을 시간).
 * 모뎀 줄(ATZ·OK·ATDT)은 표준 응답어이며 사실 주장이 아니다. 그 아래 한 줄 소개는 아카이브의 인용 기사로 뒷받침된다
 * (1998 재계 2위·2000-04 해체·추적한 경로 18개).
 */
export default function ConnectPrologue({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const ko = lang === 'ko';
  // A phone has no keys: its visitor is told to tap (the click listener below already starts the dial).
  const [touch] = useState(isTouchOnly);
  const [phase, setPhaseState] = useState<Phase>('wait');
  const phaseRef = useRef<Phase>('wait');
  const ctx = useRef<AudioContext | null>(null);
  const timers = useRef<number[]>([]);
  const [sound, setSound] = useState(() => {
    try {
      return window.localStorage.getItem(SOUND_KEY) !== 'off';
    } catch {
      return true;
    }
  });

  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const stopSound = () => {
    const a = ctx.current;
    ctx.current = null;
    if (a && a.state !== 'closed') a.close().catch(() => {});
  };

  const connect = () => {
    clearTimers();
    stopSound();
    setPhase('connected');
    later(() => setPhase('leaving'), HOLD_MS);
    later(onDone, HOLD_MS + FADE_MS);
  };

  const begin = () => {
    if (phaseRef.current !== 'wait') return;
    clearTimers();
    setPhase('dial');
    let playing = false;
    if (sound) {
      try {
        ctx.current = new AudioContext();
        playModem(ctx.current);
        playing = true;
      } catch {
        /* 소리를 낼 수 없는 환경은 화면만 보여준다 */
      }
    }
    later(connect, playing ? MODEM_SOUND_END_MS + MODEM_CONNECT_DELAY_MS : QUIET_MS);
  };

  const onKey = useCallback((ev: KeyboardEvent) => {
    // 이동용 키(Tab, Shift 등)는 접속으로 세지 않는다. 소리 끄기 버튼까지 키보드로 갈 수 있어야 한다.
    if (['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(ev.key)) return;
    if (ev.target instanceof Element && ev.target.closest('.cp-mute, .cp-alt') && (ev.key === 'Enter' || ev.key === ' ')) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (phaseRef.current === 'wait') beginRef.current();
    else if (phaseRef.current === 'dial') connectRef.current();
  }, []);
  const beginRef = useRef(begin);
  const connectRef = useRef(connect);
  beginRef.current = begin;
  connectRef.current = connect;
  // Nobody pressed anything: go in without sound.
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (phaseRef.current === 'wait') connectRef.current(); // straight to CONNECT, no sound
    }, AUTO_ENTER_MS);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const down = (ev: MouseEvent) => {
      if (ev.target instanceof Element && ev.target.closest('.cp-mute, .cp-alt')) return;
      if (phaseRef.current === 'wait') beginRef.current();
      else if (phaseRef.current === 'dial') connectRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('click', down, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('click', down, true);
      clearTimers();
      stopSound();
    };
  }, [onKey]);

  const mute = () => {
    setSound(false);
    stopSound();
    clearTimers();
    later(connect, QUIET_MS);
    try {
      window.localStorage.setItem(SOUND_KEY, 'off');
    } catch {
      /* 저장 불가 환경은 이번 방문만 */
    }
  };

  const connected = phase === 'connected' || phase === 'leaving';
  return (
    <div className={`cp cp-${phase}`} role="dialog" aria-label={ko ? '접속 화면' : 'Connect screen'}>
      <div className="cp-screen" aria-live="polite">
        <div className="cp-line">ATZ</div>
        <div className="cp-line">OK</div>
        <div className="cp-line">
          ATDT 1998
          {phase === 'wait' && <span className="cp-cursor" aria-hidden />}
        </div>
        {connected && <div className="cp-line cp-connect">CONNECT 2400</div>}
      </div>
      <p className="cp-tag">
        {ko
          ? '1998년 재계 2위였던 대우그룹은 2000년 해체됐다. 그 조각 가운데 18개가 어디로 갔는지 추적하고, 모든 단계에 출처를 달았다.'
          : "By 1998 it was Korea's second-largest group. By 2000 it was gone. We traced where 18 of its pieces went, and cite a source for every step."}
      </p>
      <p className="cp-case">{ko ? '예) 대우인터내셔널(1998) → 포스코인터내셔널(2026)' : 'e.g. Daewoo International (1998) → POSCO International (2026)'}</p>
      {phase === 'wait' && (
        <div className="cp-enter">
          <button type="button" className="cp-go" autoFocus>
            {ko ? '[ 아카이브로 들어가기 → ]' : '[ Enter the archive → ]'}
          </button>
          <small>
            {touch
              ? ko ? '또는 5초 기다리기 · 화면을 누르면 접속음이 납니다' : 'or wait 5 seconds · tap for the modem sound'
              : ko ? '또는 5초 기다리기 · 아무 키나 누르면 접속음이 납니다' : 'or wait 5 seconds · press any key for the modem sound'}
          </small>
          <a className="cp-go cp-alt" href={`/?v=old&co=daewoo-international&ev=t-daewoo-international-2019-rename${ko ? '&lang=ko' : ''}`}>
            {ko ? '[ 그래프 탐색기로 바로 가기 → ]' : '[ Open the graph explorer → ]'}
          </a>
        </div>
      )}
      {phase === 'dial' && (
        <div className="cp-sub">
          <small>{touch ? (ko ? '화면을 누르면 건너뜁니다' : 'Tap to skip') : ko ? '아무 키나 누르면 건너뜁니다' : 'Press any key to skip'}</small>
          {sound && (
            <button type="button" className="cp-mute" onClick={mute}>
              {ko ? '소리 끄기' : 'Sound off'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
