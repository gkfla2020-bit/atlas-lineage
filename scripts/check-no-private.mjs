#!/usr/bin/env node
/**
 * 비공개 리서치 자료가 저장소에 들어가지 않았는지 검사한다.
 * 대상: 추적 중인 파일, 스테이징된 파일, 아직 무시되지 않은 새 파일.
 * 하나라도 걸리면 exit 1. 걸린 파일 경로와 규칙 이름만 출력하고 내용은 출력하지 않는다.
 *
 * 패턴 문자열은 조각을 이어 만든다. 이 파일 자체가 검사에 걸리지 않게 하기 위해서다.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? process.cwd();

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

const kinds = ['SRC', 'EVT', 'ENT', 'REL', 'OPN', 'CNF', 'CON', 'UIC'].join('|');
const RULES = [
  { name: 'research-id', re: new RegExp('\\bA[1-5][a-zR]*-(?:' + kinds + ')-\\d{4}\\b') },
  { name: 'private-dir', re: new RegExp(['atlas', 'lineage', 'private'].join('-'), 'i') },
  { name: 'research-dir', re: new RegExp(['ATLAS', 'Lineage', '리서치'].join('_')) },
  { name: 'internal-path', re: new RegExp(['01', '서울경제신문'].join('_')) },
];

const files = new Set(
  [
    ...git(['ls-files', '-z']).split('\0'),
    ...git(['diff', '--cached', '--name-only', '-z']).split('\0'),
    ...git(['ls-files', '--others', '--exclude-standard', '-z']).split('\0'),
  ].filter(Boolean),
);

const hits = [];
for (const f of files) {
  if (/\.docx$/i.test(f)) {
    hits.push({ file: f, rule: 'docx-file' });
    continue;
  }
  const p = join(root, f);
  let st;
  try {
    st = statSync(p);
  } catch {
    continue; // 삭제가 스테이징된 파일
  }
  if (!st.isFile() || st.size > 20 * 1024 * 1024) continue;
  const text = readFileSync(p).toString('utf8');
  for (const r of RULES) {
    if (r.re.test(f) || r.re.test(text)) hits.push({ file: f, rule: r.name });
  }
}

if (hits.length) {
  console.error(`check:private FAILED: ${hits.length} hit(s)`);
  for (const h of hits) console.error(`  ${h.rule}\t${h.file}`);
  process.exit(1);
}
console.log(`check:private OK (${files.size} files scanned)`);
