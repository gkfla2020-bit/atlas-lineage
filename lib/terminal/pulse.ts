/**
 * 이야기 화면의 흐르는 신호(웹 전용 연출).
 * 격자 글자는 그대로 두고, 그릴 때만 연결선(예: "===>")을 1998 쪽에서 오른쪽으로 자라나는 화살표로 바꾼다.
 * SSH와 telnet에는 보내지 않는다(정지 화면). 화면이 바뀌면(칸의 글자가 달라지면) 연출을 멈춘다.
 * 움직임은 살아 있는 선(live)이 초당 약 3칸, 마지막 확인 선(last)이 절반 속도이며, 끝에서 잠시 멈춘다(깜빡임 없음).
 */
import type { Cell } from './grid';

export interface StoryPulse {
  row: number;
  col: number;
  state: 'live' | 'last';
  /** 화면에 쓰인 원래 글자(검증용). 예: "===>" */
  text: string;
}

/** now(ms)에서 이 선이 보여줄 글자. text와 같은 길이. */
export function pulseText(state: StoryPulse['state'], text: string, now: number): string {
  const n = text.length;
  const step = state === 'live' ? 320 : 640;
  const t = Math.floor(now / step) % (n + 4);
  const p = Math.min(t, n - 1);
  return text[0]!.repeat(p) + '>' + ' '.repeat(n - p - 1);
}

/**
 * 그릴 행을 연출용으로 바꾼 사본을 돌려준다. 원본 격자는 건드리지 않는다.
 * 하나라도 화면의 글자와 맞지 않으면(다른 명령이 화면을 바꿈) ok=false로 원본을 그대로 돌려준다.
 */
export function patchPulses(rows: Cell[][], pulses: StoryPulse[], now: number): { rows: Cell[][]; ok: boolean } {
  if (pulses.length === 0) return { rows, ok: false };
  const out = rows.slice();
  for (const p of pulses) {
    const line = rows[p.row];
    if (!line) return { rows, ok: false };
    const here = line.slice(p.col, p.col + p.text.length).map((c) => c.ch).join('');
    if (here !== p.text) return { rows, ok: false };
    const next = pulseText(p.state, p.text, now);
    const copy = line.slice();
    for (let i = 0; i < next.length; i++) copy[p.col + i] = { ...line[p.col + i]!, ch: next[i]! };
    out[p.row] = copy;
  }
  return { rows: out, ok: true };
}
