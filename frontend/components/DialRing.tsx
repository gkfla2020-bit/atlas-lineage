'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import './dial-ring.css';

/** 소리 설정(켬/끔). 방문자가 한 번 끄면 다음 방문에도 꺼져 있다. */
export const SOUND_KEY = 'atlas.sound';
/** 벨은 세션당 한 번만 울린다. 다시 2026으로 갈 때마다 기다리게 하지 않는다. */
const SEEN_KEY = 'atlas.dial.seen';
const RING_MS = 1500;

/** 이번 세션에 벨을 울릴지. 움직임 줄이기를 켠 방문자와 이미 들은 방문자는 건너뛴다. */
export function shouldRing(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return window.sessionStorage.getItem(SEEN_KEY) !== '1';
  } catch {
    return false;
  }
}

/** 합성음 벨소리(440 Hz + 480 Hz 두 번). 외부 음원을 쓰지 않는다. */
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

/**
 * 1998에서 2026으로 건너가기 전 한 번 울리는 전화벨(F5 · TO 2026).
 * 1.5초 뒤, 또는 아무 키나 클릭으로 끝나고 onDone을 부른다.
 */
export default function DialRing({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const ko = lang === 'ko';
  const audio = useRef<AudioContext | null>(null);
  const done = useRef(false);
  /** 소리를 멈춘다. 이미 닫힌 컨텍스트는 다시 닫지 않는다. */
  const stopSound = () => {
    const a = audio.current;
    audio.current = null;
    if (a && a.state !== 'closed') a.close().catch(() => {});
  };
  const [sound, setSound] = useState(() => {
    try {
      return window.localStorage.getItem(SOUND_KEY) !== 'off';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const finish = () => {
      if (done.current) return;
      done.current = true;
      stopSound();
      onDone();
    };
    try {
      window.sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* 저장 불가 환경은 다음에도 울린다 */
    }
    if (sound) {
      try {
        audio.current = new AudioContext();
        playRing(audio.current);
      } catch {
        /* 소리를 낼 수 없는 환경은 화면만 보여준다 */
      }
    }
    const t = window.setTimeout(finish, RING_MS);
    const key = (ev: KeyboardEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
      finish();
    };
    window.addEventListener('keydown', key, true);
    // 소리 끄기 버튼은 건너뛰지 않는다.
    const skip = (ev: PointerEvent) => {
      if (ev.target instanceof Element && ev.target.closest('.dial-mute')) return;
      finish();
    };
    window.addEventListener('pointerdown', skip, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('pointerdown', skip, true);
      stopSound();
    };
    // 한 번만 울린다: 소리 설정이 바뀌어도 다시 시작하지 않는다.
  }, []);

  const mute = () => {
    setSound(false);
    stopSound();
    try {
      window.localStorage.setItem(SOUND_KEY, 'off');
    } catch {
      /* 저장 불가 환경은 이번 방문만 */
    }
  };

  return (
    <div className="dial-ring" role="status" aria-live="polite">
      <svg viewBox="0 0 160 110" width="200" aria-hidden className="dial-handset">
        <g transform="rotate(-24 80 60)">
          <path d="M26 62 C 26 40, 134 40, 134 62" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" />
          <path d="M16 58 h26 v26 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 z" fill="currentColor" />
          <path d="M118 58 h26 v26 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 z" fill="currentColor" />
        </g>
        <path d="M6 22 q-6 12 0 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="dial-wave" />
        <path d="M154 22 q6 12 0 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="dial-wave" />
        <path d="M-4 14 q-10 20 0 40" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="dial-wave w2" />
        <path d="M164 14 q10 20 0 40" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="dial-wave w2" />
      </svg>
      <div className="dial-text">{ko ? '따르르르릉… 2026으로 겁니다' : 'RING … RING … calling 2026'}</div>
      <small>{ko ? '아무 키나 누르면 건너뜁니다' : 'Press any key to skip'}</small>
      {sound && (
        <button type="button" className="dial-mute" onClick={mute}>
          {ko ? '소리 끄기' : 'Sound off'}
        </button>
      )}
    </div>
  );
}
