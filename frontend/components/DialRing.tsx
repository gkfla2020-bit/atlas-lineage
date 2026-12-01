'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { HANGUP_LEAD_MS, MODEM_CONNECT_DELAY_MS, modemEndMs, modemSegments } from '@/lib/terminal/modem';
import { playModem } from './modem-audio';
import { isTouchOnly } from './touch';
import './dial-ring.css';

/** 소리 설정(켬/끔). 방문자가 한 번 끄면 다음 방문에도 꺼져 있다. */
export const SOUND_KEY = 'atlas.sound';
/** 소리를 끈 방문자가 기다리는 시간. */
const QUIET_MS = 1500;
/** CONNECT가 뜬 뒤 잠깐 머무는 시간. */
const HOLD_MS = 350;
/** 거는 번호는 가려는 해(연도)다. */
const NUMBER = '2026';

/** 2026으로 갈 때마다 다시 걸기 화면을 보여 준다. 움직임 줄이기를 켠 방문자만 건너뛴다. */
export function shouldRing(): boolean {
  try {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** 탭 세션에서 2026으로 건너가며 접속음을 낸 적이 있는지. */
const RUNG_KEY = 'atlas.dial.rung';
/** sessionStorage를 쓸 수 없는 환경에서는 이 페이지 안에서만 기억한다. */
let rungInPage = false;

/**
 * 이번 다시 걸기가 접속음 전체(약 8초)를 낼 차례인지 정하고 기록한다. 2026-12-01 결정: 접속음 전체는 탭 세션의
 * 첫 전환에만 내고, 두 번째부터는 같은 모뎀 문구를 소리 없이 1.5초 보여 준다. 클릭·키 처리기에서 한 번만 부른다
 * (렌더나 effect 안에서 부르면 개발 모드의 두 번 실행이 첫 접속음을 먹는다).
 */
export function takeFirstRing(): boolean {
  let seen = rungInPage;
  try {
    // 소리를 끈 방문자는 소리 없는 화면을 본다. 첫 접속음 차례는 소리를 다시 켤 때까지 남겨 둔다.
    if (window.localStorage.getItem(SOUND_KEY) === 'off') return false;
    seen = seen || window.sessionStorage.getItem(RUNG_KEY) === '1';
    window.sessionStorage.setItem(RUNG_KEY, '1');
  } catch {
    /* 저장 불가 환경은 이 페이지만 */
  }
  rungInPage = true;
  return !seen;
}

interface ScriptLine {
  at: number;
  text: string;
}

/** 모뎀의 표준 응답어만 쓴다(화면의 연출이며 사실 주장이 아니다). */
function script(sound: boolean): { lines: ScriptLine[]; end: number } {
  if (!sound) {
    return {
      lines: [
        { at: 0, text: 'ATH0' },
        { at: 200, text: 'NO CARRIER' },
        { at: 450, text: `ATDT ${NUMBER}` },
        { at: 900, text: 'CONNECT 2400' },
      ],
      end: QUIET_MS,
    };
  }
  const connect = modemEndMs(modemSegments(NUMBER, { hangup: true })) + MODEM_CONNECT_DELAY_MS;
  return {
    lines: [
      { at: 0, text: 'ATH0' },
      { at: 220, text: 'NO CARRIER' },
      { at: HANGUP_LEAD_MS, text: `ATDT ${NUMBER}` },
      { at: connect, text: 'CONNECT 2400' },
    ],
    end: connect + HOLD_MS,
  };
}

/**
 * 1998에서 2026으로 건너가기 전의 다시 걸기(F5 · TO 2026). 끊고(ATH0, NO CARRIER) 번호 2026을 걸고(ATDT 2026)
 * 접속음이 끝나면 CONNECT가 뜬 뒤 넘어간다. 소리는 DIAL 명령과 같다(modem-audio.ts).
 * `ring`이 false면(탭 세션의 두 번째 전환부터) 소리 없이 1.5초만 보여 준다.
 * 아무 키나 클릭으로 건너뛰면 onDone을 부른다.
 */
export default function DialRing({ lang, ring, onDone }: { lang: Lang; ring: boolean; onDone: () => void }) {
  const ko = lang === 'ko';
  const [touch] = useState(isTouchOnly);
  const audio = useRef<AudioContext | null>(null);
  const done = useRef(false);
  const timers = useRef<number[]>([]);
  const finishRef = useRef<(() => void) | null>(null);
  const [shown, setShown] = useState<string[]>([]);
  /** 소리를 멈춘다. 이미 닫힌 컨텍스트는 다시 닫지 않는다. */
  const stopSound = () => {
    const a = audio.current;
    audio.current = null;
    if (a && a.state !== 'closed') a.close().catch(() => {});
  };
  const [sound, setSound] = useState(() => {
    if (!ring) return false;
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
    finishRef.current = finish;
    let playing = false;
    if (sound) {
      try {
        audio.current = new AudioContext();
        playModem(audio.current, modemSegments(NUMBER, { hangup: true }));
        playing = true;
      } catch {
        /* 소리를 낼 수 없는 환경은 화면만 보여준다 */
      }
    }
    const plan = script(playing);
    for (const l of plan.lines) timers.current.push(window.setTimeout(() => setShown((s) => [...s, l.text]), l.at));
    timers.current.push(window.setTimeout(finish, plan.end));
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
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('pointerdown', skip, true);
      stopSound();
    };
    // 한 번만 건다: 소리 설정이 바뀌어도 다시 시작하지 않는다.
  }, []);

  const mute = () => {
    setSound(false);
    stopSound();
    // 남은 줄을 바로 보여 주고 소리를 끈 방문자와 같은 시간 뒤에 넘어간다.
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setShown(['ATH0', 'NO CARRIER', `ATDT ${NUMBER}`, 'CONNECT 2400']);
    timers.current.push(window.setTimeout(() => finishRef.current?.(), QUIET_MS));
    try {
      window.localStorage.setItem(SOUND_KEY, 'off');
    } catch {
      /* 저장 불가 환경은 이번 방문만 */
    }
  };

  return (
    <div className="dial-ring" role="status" aria-live="polite">
      <div className="dial-screen">
        {shown.map((t, i) => (
          <div key={i} className={t.startsWith('CONNECT') ? 'dial-line connect' : 'dial-line'}>
            {t}
          </div>
        ))}
      </div>
      <small>{touch ? (ko ? '화면을 누르면 건너뜁니다' : 'Tap to skip') : ko ? '아무 키나 누르면 건너뜁니다' : 'Press any key to skip'}</small>
      {sound && (
        <button type="button" className="dial-mute" onClick={mute}>
          {ko ? '소리 끄기' : 'Sound off'}
        </button>
      )}
    </div>
  );
}
