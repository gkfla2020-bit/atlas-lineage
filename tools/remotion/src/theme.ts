// ATLAS Lineage 제품과 같은 색: 어두운 바탕, 청록(살아 있는 신호), 호박색(강조), 빨강(끊김), 회색(빈칸).
export const C = {
  bg: '#06090d', panel: '#0c141c', line: '#1d3a44', text: '#f5ead2', sub: '#9a927c',
  cyan: '#3ee8ff', amber: '#ffb43a', red: '#ff7a70', gray: '#8a909a', yellow: '#e3c58a', green: '#6bf19a', paper: '#efe6d0', ink: '#2a2118',
} as const;
export const MONO = "Menlo, 'SF Mono', 'D2Coding', monospace";
export const SANS = "'Helvetica Neue', Arial, 'Apple SD Gothic Neo', sans-serif";
export const FPS = 30;
export const sec = (s: number) => Math.round(s * FPS);
export const STATE_COLOR = { live: C.cyan, last: C.yellow, ended: C.red, gap: C.gray } as const;
