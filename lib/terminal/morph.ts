/**
 * TO 2026 모핑(순수 함수). 1998 화면의 글자 하나하나가 점이 되어 2026 그래프 노드 자리로 모인다.
 *  0 ─ DISSOLVE(0.55s): 글자가 제자리에서 흔들리며 점으로 바뀐다(이 사이 그래프가 자리 잡는다)
 *    ─ TRAVEL_END(2.5s): 점이 노드로 날아가며 호박색 → 청록으로 바뀐다. 뒤의 검은 막이 걷힌다
 *    ─ FADE_END(3.1s): 점이 사라지고 대시보드를 조작할 수 있다
 * 전체 3.1초 < 4초. 줄이는 동작 선호(reduced motion)면 0.3초 페이드만 한다.
 */
export const MORPH = { dissolve: 550, travelEnd: 2500, fadeEnd: 3100, reduced: 300 } as const;

export interface Particle {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  ch: string;
  /** 0~1: 출발을 조금씩 엇갈리게 */
  delay: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** 결정적 의사난수(같은 화면이면 같은 움직임) */
export function rand(seed: number): number {
  let x = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** 글자 i를 노드 상자 하나에 배정하고 상자 안의 한 점을 고른다. 노드가 없으면 화면 가운데로. */
export function assignTargets(n: number, targets: Rect[], fallback: { x: number; y: number }): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    if (!targets.length) {
      out.push({ x: fallback.x + (rand(i * 7 + 1) - 0.5) * 40, y: fallback.y + (rand(i * 7 + 2) - 0.5) * 40 });
      continue;
    }
    const r = targets[i % targets.length]!;
    out.push({ x: r.x + r.w * (0.15 + 0.7 * rand(i * 13 + 3)), y: r.y + r.h * (0.25 + 0.5 * rand(i * 13 + 5)) });
  }
  return out;
}

/** 시각 t(ms)에서 점 하나의 위치·크기·색 섞임(0=호박, 1=청록)·글자 표시 여부 */
export function frame(p: Particle, t: number, cell: number): { x: number; y: number; size: number; mix: number; text: boolean; alpha: number } {
  if (t <= MORPH.dissolve) {
    const k = t / MORPH.dissolve;
    const wob = Math.sin((t / 60 + p.delay * 10) * 1.7) * k * 1.5;
    return { x: p.sx + wob, y: p.sy, size: cell, mix: 0, text: k < 0.6, alpha: 1 };
  }
  const span = MORPH.travelEnd - MORPH.dissolve;
  const local = clamp01((t - MORPH.dissolve - p.delay * span * 0.25) / (span * 0.75));
  const e = easeInOutCubic(local);
  // 살짝 휘어 날아가게(직선보다 덜 기계적)
  const arc = Math.sin(Math.PI * e) * (40 + 60 * p.delay);
  const x = p.sx + (p.tx - p.sx) * e;
  const y = p.sy + (p.ty - p.sy) * e - arc;
  const size = Math.max(2, cell * (1 - e) + 2.5 * e);
  const alpha = t <= MORPH.travelEnd ? 1 : 1 - clamp01((t - MORPH.travelEnd) / (MORPH.fadeEnd - MORPH.travelEnd));
  return { x, y, size, mix: e, text: false, alpha };
}

/** 대시보드를 가리는 검은 막의 불투명도: 이동 후반에 걷힌다 */
export function curtain(t: number): number {
  const start = MORPH.dissolve + (MORPH.travelEnd - MORPH.dissolve) * 0.35;
  return 1 - clamp01((t - start) / (MORPH.travelEnd - start));
}

export function mixColor(a: [number, number, number], b: [number, number, number], k: number): string {
  const c = a.map((v, i) => Math.round(v + (b[i]! - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** The first non-empty list of landing spots, in priority order (new arrival rows, then graph nodes, then list items). */
export function pickTargets(groups: Rect[][]): Rect[] {
  return groups.find((g) => g.length > 0) ?? [];
}
