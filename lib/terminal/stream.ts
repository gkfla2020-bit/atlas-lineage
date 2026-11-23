/**
 * 2400bps 전송 연출 계산(순수 함수). 화면 루프가 프레임마다 지난 시간으로 쓸 글자 수를 묻는다.
 * 소수 부분은 다음 프레임으로 넘겨, 프레임 속도와 상관없이 평균이 정확히 cps가 되게 한다.
 */

/** 한 프레임이 이보다 길면(탭 전환 뒤 등) 잘라서 한꺼번에 쏟아지지 않게 한다. */
export const MAX_FRAME_MS = 250;

export function charsDue(elapsedMs: number, cps: number, carry = 0): { n: number; carry: number } {
  const ms = Math.max(0, Math.min(MAX_FRAME_MS, Number.isFinite(elapsedMs) ? elapsedMs : 0));
  const exact = (ms * Math.max(0, cps)) / 1000 + Math.max(0, carry);
  const n = Math.floor(exact);
  return { n, carry: exact - n };
}

export type Speed = '2400' | 'fast';
export const SPEED_KEY = 'atlas.speed';

/** 저장된 속도 읽기. 처음 방문(값 없음)은 2400bps 연출이 기본이다. */
export function readSpeed(store: Pick<Storage, 'getItem'> | null | undefined): Speed {
  try {
    return store?.getItem(SPEED_KEY) === 'fast' ? 'fast' : '2400';
  } catch {
    return '2400';
  }
}

export function writeSpeed(store: Pick<Storage, 'setItem'> | null | undefined, speed: Speed): void {
  try {
    store?.setItem(SPEED_KEY, speed);
  } catch {
    /* 저장할 수 없는 환경(사생활 보호 모드 등)은 이번 방문만 기억 */
  }
}
