'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { MODEM_CONNECT_DELAY_MS, MODEM_SOUND_END_MS } from '@/lib/terminal/modem';
import { playModem } from './modem-audio';
import { SOUND_KEY } from './DialRing';
import './connect-prologue.css';

/** 소리를 끈 방문자가 접속 줄을 기다리는 시간. */
const QUIET_MS = 500;
/** CONNECT가 뜬 뒤 파란 화면으로 머무는 시간, 그리고 사라지는 시간. */
const HOLD_MS = 700;
const FADE_MS = 450;

type Phase = 'wait' | 'dial' | 'connected' | 'leaving';

/**
 * 서막(시안, ?prologue=connect): 검은 화면에서 모뎀이 접속을 기다린다. 아무 키나 누르거나 누르면
 * 접속음이 나고(번호 1998), 끝에 CONNECT 2400이 뜬 뒤 화면이 파랗게 바뀌며 터미널로 넘어간다.
 * 브라우저는 키·클릭 없이는 소리를 막으므로 "누르는 순간"이 소리를 시작할 수 있는 유일한 자리다.
 * 접속음 중에 다시 누르면 건너뛴다. 화면의 줄은 모뎀의 표준 응답어이며 사실 주장이 아니다.
 */
export default function ConnectPrologue({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const ko = lang === 'ko';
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
    if (ev.target instanceof Element && ev.target.closest('.cp-mute') && (ev.key === 'Enter' || ev.key === ' ')) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (phaseRef.current === 'wait') beginRef.current();
    else if (phaseRef.current === 'dial') connectRef.current();
  }, []);
  const beginRef = useRef(begin);
  const connectRef = useRef(connect);
  beginRef.current = begin;
  connectRef.current = connect;

  useEffect(() => {
    const down = (ev: MouseEvent) => {
      if (ev.target instanceof Element && ev.target.closest('.cp-mute')) return;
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
      {phase === 'wait' && (
        <button type="button" className="cp-go" autoFocus>
          {ko ? '아무 키나 누르면 접속합니다' : 'Press any key to connect'}
        </button>
      )}
      {phase === 'dial' && (
        <div className="cp-sub">
          <small>{ko ? '아무 키나 누르면 건너뜁니다' : 'Press any key to skip'}</small>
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
