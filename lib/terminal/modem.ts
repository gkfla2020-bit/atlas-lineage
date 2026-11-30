/**
 * 2400 bps 모뎀(V.22bis) 접속음의 악보. 소리 자체는 웹 화면이 Web Audio로 합성한다(외부 음원 없음).
 * 이 파일은 "언제 어떤 주파수가 나오는가"만 담는 순수 데이터라 DOM 없이 시험할 수 있다.
 *
 * 순서는 실제 접속과 같다.
 *   1. 발신음(350+440 Hz)  2. 번호 누름음 DTMF "1998"  3. 릴레이 딸깍  4. 신호음(한 번)
 *   5. 응답음 2100 Hz(450 ms마다 위상 반전)  6. 응답 쪽 2400 Hz 반송파, 호출 쪽 1200 Hz 반송파
 *   7. 훈련 신호(두 반송파 둘레의 지지직)  8. 데이터 구간(낮아진 잡음)  9. 스피커 꺼짐 → CONNECT
 * 주파수는 ITU-T V.25 · V.22bis와 DTMF 표준값이다. 길이는 7초대로 줄였다(실제는 10~30초).
 */

/** DTMF 열·행 주파수(Hz). */
export const DTMF: Record<string, [low: number, high: number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '0': [941, 1336],
};

export type ModemSegment =
  /** 한 개 이상의 사인파를 겹친다. flipEvery가 있으면 그 간격(ms)마다 위상을 180도 뒤집는다. */
  | { kind: 'tone'; at: number; dur: number; freqs: number[]; gain: number; flipEvery?: number }
  /** 대역 통과 잡음. center 둘레 Hz, q가 클수록 좁다. */
  | { kind: 'noise'; at: number; dur: number; center: number; q: number; gain: number }
  /** 릴레이가 붙는 짧은 딸깍. */
  | { kind: 'click'; at: number; gain: number };

export const DIAL_NUMBER = '1998';
const DTMF_ON = 90;
const DTMF_OFF = 70;

function build(number: string): ModemSegment[] {
  const s: ModemSegment[] = [];
  // 1. 발신음
  s.push({ kind: 'tone', at: 0, dur: 800, freqs: [350, 440], gain: 0.05 });
  // 2. DTMF: 누른 번호(처음 접속은 1998, 다시 걸기는 2026)
  let t = 950;
  for (const d of number) {
    const pair = DTMF[d];
    if (!pair) continue;
    s.push({ kind: 'tone', at: t, dur: DTMF_ON, freqs: [...pair], gain: 0.05 });
    t += DTMF_ON + DTMF_OFF;
  }
  // 3. 교환기 릴레이
  s.push({ kind: 'click', at: t + 150, gain: 0.06 });
  // 4. 신호음(한 번)
  const ring = t + 450;
  s.push({ kind: 'tone', at: ring, dur: 1000, freqs: [440, 480], gain: 0.045 });
  // 5. 응답음 2100 Hz
  const ans = ring + 1250;
  s.push({ kind: 'tone', at: ans, dur: 1350, freqs: [2100], gain: 0.04, flipEvery: 450 });
  // 6. 반송파: 응답 쪽 2400 Hz, 이어 호출 쪽 1200 Hz
  const car = ans + 1350 + 75;
  s.push({ kind: 'tone', at: car, dur: 300, freqs: [2400], gain: 0.035 });
  s.push({ kind: 'tone', at: car + 220, dur: 300, freqs: [1200], gain: 0.035 });
  // 7. 훈련 신호: 두 반송파 둘레의 잡음이 한꺼번에 터진다
  const train = car + 520;
  s.push({ kind: 'noise', at: train, dur: 1100, center: 1200, q: 3, gain: 0.07 });
  s.push({ kind: 'noise', at: train, dur: 1100, center: 2400, q: 3, gain: 0.07 });
  s.push({ kind: 'noise', at: train + 200, dur: 900, center: 1800, q: 0.9, gain: 0.04 });
  // 8. 데이터 구간: 낮고 고른 지지직
  const data = train + 1100;
  s.push({ kind: 'noise', at: data, dur: 900, center: 1200, q: 5, gain: 0.025 });
  s.push({ kind: 'noise', at: data, dur: 900, center: 2400, q: 5, gain: 0.025 });
  return s;
}

/** 번호 입력 앞의 수화기 내려놓는 딸깍과 잠깐의 침묵(다시 걸기). */
export const HANGUP_LEAD_MS = 450;

/**
 * 접속음 악보. number는 거는 번호(숫자만 소리가 난다). hangup이면 맨 앞에 끊는 딸깍을 넣고
 * 나머지를 뒤로 민다(이미 접속한 상태에서 다시 거는 경우).
 */
export function modemSegments(number: string = DIAL_NUMBER, opts: { hangup?: boolean } = {}): ModemSegment[] {
  const base = build(number);
  if (!opts.hangup) return base;
  return [{ kind: 'click', at: 0, gain: 0.06 }, ...base.map((g) => ({ ...g, at: g.at + HANGUP_LEAD_MS }) as ModemSegment)];
}

/** 마지막 소리가 끝나는 시각(ms). */
export function modemEndMs(segments: readonly ModemSegment[]): number {
  return Math.max(...segments.map((g) => (g.kind === 'click' ? g.at + 10 : g.at + g.dur)));
}

/** 처음 접속(번호 1998)의 악보. */
export const MODEM_SEGMENTS: readonly ModemSegment[] = modemSegments();

export const MODEM_SOUND_END_MS = modemEndMs(MODEM_SEGMENTS);
/** 스피커가 꺼진 뒤 CONNECT가 나오기까지(ms). */
export const MODEM_CONNECT_DELAY_MS = 250;
export const MODEM_TOTAL_MS = MODEM_SOUND_END_MS + MODEM_CONNECT_DELAY_MS;
