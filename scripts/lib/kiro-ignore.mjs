/**
 * Kiroween 규정: 저장소 루트의 /.kiro(specs·hooks·steering)는 반드시 커밋돼야 한다.
 * .gitignore 내용이 .kiro나 그 하위 폴더를 숨기는지 판단한다.
 */
import ignore from 'ignore';

export const KIRO_PATHS = [
  '.kiro/',
  '.kiro/specs/',
  '.kiro/specs/01-terminal-resurrection/requirements.md',
  '.kiro/hooks/',
  '.kiro/hooks/validate-lineage-json.json',
  '.kiro/steering/',
  '.kiro/steering/product.md',
  '.kiro/settings/mcp.json',
];

/** .gitignore 내용으로 숨겨지는 .kiro 경로 목록(비어 있으면 안전). */
export function hiddenKiroPaths(gitignoreText) {
  const ig = ignore().add(String(gitignoreText ?? ''));
  return KIRO_PATHS.filter((p) => ig.ignores(p));
}
