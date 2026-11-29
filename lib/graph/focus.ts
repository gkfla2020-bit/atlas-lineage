/**
 * 터미널에서 방금 조회한 회사 → 2026 그래프의 노드(spec 04 요구 4.1, v4 2026-11-29).
 * 지금 상태 노드(o:<key>)가 있으면 그것, 없으면 시작 노드(c:<key>), 그것도 없으면 그 회사의 아무 노드.
 * 그래프에 그 회사가 없으면 null(대시보드는 기본 선택으로 연다).
 */
export interface FocusNode {
  id: string;
  companyKey?: string | null;
}
export function focusNodeId(nodes: readonly FocusNode[], companyKey: string | null | undefined): string | null {
  if (!companyKey) return null;
  const ids = new Set(nodes.map((n) => n.id));
  if (ids.has(`o:${companyKey}`)) return `o:${companyKey}`;
  if (ids.has(`c:${companyKey}`)) return `c:${companyKey}`;
  return nodes.find((n) => n.companyKey === companyKey)?.id ?? null;
}
