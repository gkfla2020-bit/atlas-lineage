/**
 * 데모 영상 0:45-1:15용: 근거 규칙이 실제로 막는 장면을 한 번 재현한다(v4, 2026-11-29).
 * 저장소 파일은 바꾸지 않는다. daewoo.json을 메모리에 복사해 두 가지 잘못을 넣고,
 * 커밋 전 훅(validate-lineage-json)이 부르는 것과 같은 검사(validatePublic)를 돌린다.
 *   1. 연합뉴스 전재 기사에 원문 발췌를 넣는다 → 'wire-excerpt' (타 매체는 우리 문장만)
 *   2. 출처 없는 사건을 하나 지어 넣는다 → 'no-sources' (근거 없는 사실 = 환각)
 * 둘 다 BLOCKED로 끝나고, 원래 데이터는 통과(PASS)하는 것을 함께 보여 준다. 종료 코드 0 = 재현 성공.
 *
 *   npx tsx scripts/demo-blocked.ts
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validatePublic } from './validate-data';

type Obj = Record<string, any>;
const group = JSON.parse(readFileSync(resolve(process.cwd(), 'data/groups/daewoo.json'), 'utf8')) as Obj;
const clone = () => JSON.parse(JSON.stringify(group)) as Obj;
const rules = (g: Obj) => validatePublic(g).issues.map((i) => i.rule);

const base = rules(group);
console.log(`original data: ${base.length === 0 ? 'PASS' : 'FAIL ' + base.join(',')} (${group.events.length} events)`);

// 1. 타 매체(연합 전재) 인용에 원문 발췌를 넣는다
const g1 = clone();
const wire = new Set(g1.sources.filter((s: Obj) => s.wire).map((s: Obj) => s.id));
const e1 = g1.events.find((e: Obj) => wire.has(e.sourceArticle.source));
e1.sourceArticle.excerpt = '(a verbatim sentence copied from the Yonhap story)';
const r1 = rules(g1);
console.log(`1. Yonhap excerpt pasted into ${e1.id}: ${r1.includes('wire-excerpt') ? 'BLOCKED' : 'NOT BLOCKED'} (${[...new Set(r1)].join(', ')})`);

// 2. 출처 없는 사건(지어낸 사실)
const g2 = clone();
g2.events.push({ ...g2.events[0], id: 'evt-invented', title: { en: 'An invented turning point', ko: '지어낸 분기점' }, sources: [], verified: false });
const r2 = rules(g2);
console.log(`2. event without a source: ${r2.includes('no-sources') ? 'BLOCKED' : 'NOT BLOCKED'} (${[...new Set(r2)].join(', ')})`);

const ok = base.length === 0 && r1.includes('wire-excerpt') && r2.includes('no-sources');
console.log(ok ? 'reproduced: both edits are blocked, the archive passes' : 'NOT reproduced');
process.exit(ok ? 0 : 1);
