/**
 * 사건 유형 9축 + subtype 매핑(데이터는 data/schema/event-types.json).
 *
 * 대우 코퍼스는 하이픈 형식(workout-exit), 미국 코퍼스는 스네이크 형식(chapter11)을 쓴다.
 * 그래프 색·범례·한미 비교 지표는 이 9개 축만 본다. 원래 유형 문자열은 subtype으로 남는다.
 * 표에 없는 유형은 validate:data가 실패 처리한다(미매핑 유형이 조용히 늘지 않게).
 */
import table from '@/data/schema/event-types.json';
import type { Localized } from '@/lib/types';

export interface EventAxisDef {
  id: string;
  label: Localized;
  types: string[];
}

export const EVENT_AXES: readonly EventAxisDef[] = table.axes as EventAxisDef[];

/** subtype(원래 유형) → 축. */
export const AXIS_OF_TYPE: ReadonlyMap<string, string> = new Map(
  EVENT_AXES.flatMap((axis) => axis.types.map((type) => [type, axis.id] as const)),
);

export const AXIS_IDS: readonly string[] = EVENT_AXES.map((a) => a.id);

export const AXIS_LABEL: Readonly<Record<string, Localized>> = Object.fromEntries(
  EVENT_AXES.map((a) => [a.id, a.label]),
);

/** 축 하나에 속한 유형들(범례·필터용). */
export function typesOfAxis(axisId: string): readonly string[] {
  return EVENT_AXES.find((a) => a.id === axisId)?.types ?? [];
}

/** 유형이 속한 축. 표에 없으면 null(= 미매핑). */
export function axisOf(type: string): string | null {
  return AXIS_OF_TYPE.get(type) ?? null;
}

/** 매핑되지 않은 유형만 골라낸다(validate:data가 이 목록으로 실패 판정). */
export function unmappedTypes(types: Iterable<string>): string[] {
  const out = new Set<string>();
  for (const t of types) if (!AXIS_OF_TYPE.has(t)) out.add(t);
  return [...out].sort();
}
