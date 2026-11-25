/**
 * 사건 유형 → 상위 축 매핑(data/schema/event-types.json, 2026-11-24 팀 검수 보고서의 초안).
 * 아직 사람이 확정하지 않았다(status "draft"). 화면·지표·색·범례에는 쓰지 않고,
 * validate:data가 "매핑표에 없는 유형"을 잡는 데만 쓴다.
 */
import table from '@/data/schema/event-types.json';

export type TypeSet = 'daewoo' | 'us';

interface Axis {
  id: string;
  name: string;
  daewoo: string[];
  us: string[];
}

export const EVENT_AXES_STATUS: string = table.status;
const AXES = table.axes as Axis[];

/** 유형이 속한 축 id. 매핑표에 없으면 null. */
export function axisOf(set: TypeSet, type: string): string | null {
  return AXES.find((a) => a[set].includes(type))?.id ?? null;
}

/** 두 축 이상에 들어간 유형(매핑표 자체의 오류). */
export function duplicateTypes(): string[] {
  const out: string[] = [];
  for (const set of ['daewoo', 'us'] as const) {
    const seen = new Set<string>();
    for (const t of AXES.flatMap((a) => a[set])) {
      if (seen.has(t)) out.push(`${set}:${t}`);
      seen.add(t);
    }
  }
  return out;
}
