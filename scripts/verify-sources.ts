/**
 * 출처 대조(spec 02 task 2.4, 2026-11-24 검수 항목 a). 네트워크를 쓰지 않는다.
 *
 * data/groups/daewoo.json의 출처마다, 저장해 둔 기사 원문 사본(`scripts/research/fetch-articles.ts`가
 * 만드는 `<id>.json`: title, publishedAtKst, body)을 읽어
 * - 발췌가 원문에 글자 그대로 있는지(공백만 하나로 모으고 NFC로 맞춘다. 따옴표 등은 바꾸지 않는다)
 * - 제목, 입력일이 같은지
 * 를 본다. 결과만 쓴다. 발췌 글자는 결과 파일에도 화면 출력에도 넣지 않는다.
 *
 * 대조하지 않는 것
 * - 타 매체 기사(통신사 전재 포함): 저장소에 발췌가 없다(2026-11-23 08:55 결정). 비공개 사본으로
 *   대조해야 하므로 여기서는 "대조 보류"로만 센다.
 * - 원문 사본이 없는 출처: "사본 없음"으로 센다. 기록(일치/불일치)은 만들지 않는다.
 *
 * 사용
 *   npx tsx scripts/verify-sources.ts                       # 결과만 출력(파일 안 씀)
 *   npx tsx scripts/verify-sources.ts --cache <폴더> --write # data/verification/sources.json에 씀
 *   옵션: --out <파일>(쓸 곳), --strict(불일치·사본 없음이 있으면 exit 1)
 *   사본 폴더 기본값: ATLAS_ARTICLE_CACHE 또는 .cache/articles (둘 다 git이 무시하는 곳에 둔다)
 *
 * 기사 원문 사본은 저작권이 있는 전문이다. 저장소에 넣지 않는다(.cache/는 git 무시).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

type Obj = Record<string, unknown>;
interface Citation {
  source: string;
  excerpt?: string | null;
}
interface SourceRow {
  id: string;
  title: string;
  publishedAt: string;
  url: string;
  lang: string;
  wire?: string | null;
  via?: string | null;
}
export interface CachedPage {
  title: string | null;
  publishedAtKst: string | null;
  body: string;
}
export type Check = '일치' | '불일치';
export interface VerificationRow {
  id: string;
  /** 출처의 발췌가 모두 원문에 있으면 '일치' */
  excerptCheck: Check;
  excerpts: number;
  matched: number;
  titleCheck: Check | '없음';
  dateCheck: Check | '없음';
  /** 대조에 쓴 사본의 sha256(본문). 사본을 다시 받았을 때 같은 글인지 알 수 있게 */
  bodyHash: string;
}
export interface VerifyResult {
  records: VerificationRow[];
  noCopy: string[];
  heldBack: string[];
  noExcerpt: string[];
}

export const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
const sha = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');

/** 그룹 파일의 모든 인용(사건, 계열사 소속·승계 근거, 그룹 근거)을 출처별로 모은다. */
export function excerptsBySource(group: Obj): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const add = (c: Citation | null | undefined) => {
    if (!c || typeof c.source !== 'string') return;
    const list = out.get(c.source) ?? [];
    if (typeof c.excerpt === 'string' && c.excerpt.trim()) list.push(c.excerpt);
    out.set(c.source, list);
  };
  for (const e of (group.events as Obj[]) ?? []) {
    add(e.sourceArticle as Citation);
    for (const c of (e.additionalSources as Citation[]) ?? []) add(c);
  }
  for (const a of (group.affiliates as Obj[]) ?? []) {
    for (const c of (a.membershipEvidence as Citation[]) ?? []) add(c);
    for (const c of ((a.successor as Obj | null)?.evidence as Citation[]) ?? []) add(c);
  }
  for (const v of Object.values((group.eraEvidence as Record<string, Citation[]>) ?? {})) for (const c of v ?? []) add(c);
  for (const k of ['founder', 'chairman']) for (const c of ((group[k] as Obj | null)?.evidence as Citation[]) ?? []) add(c);
  return out;
}

/** 출처 ID에 맞는 사본 파일 이름 후보: `sed-10099961` → `sed-10099961.json`, `10099961.json` */
export function cacheNames(id: string): string[] {
  const names = [`${id}.json`];
  const m = /^sed-(\d+)$/.exec(id);
  if (m) names.push(`${m[1]}.json`);
  return names;
}

export function verifyGroup(group: Obj, readCached: (id: string) => CachedPage | null): VerifyResult {
  const sources = (group.sources as SourceRow[]) ?? [];
  const byId = excerptsBySource(group);
  const res: VerifyResult = { records: [], noCopy: [], heldBack: [], noExcerpt: [] };
  for (const s of [...sources].sort((x, y) => x.id.localeCompare(y.id))) {
    if (s.wire) {
      res.heldBack.push(s.id);
      continue;
    }
    const excerpts = byId.get(s.id) ?? [];
    if (!excerpts.length) {
      res.noExcerpt.push(s.id);
      continue;
    }
    const page = readCached(s.id);
    if (!page || typeof page.body !== 'string' || !page.body) {
      res.noCopy.push(s.id);
      continue;
    }
    const body = norm(page.body);
    const matched = excerpts.filter((x) => body.includes(norm(x))).length;
    const title = page.title ? (norm(page.title) === norm(s.title) ? '일치' : '불일치') : '없음';
    const date = page.publishedAtKst ? (page.publishedAtKst === s.publishedAt ? '일치' : '불일치') : '없음';
    res.records.push({
      id: s.id,
      excerptCheck: matched === excerpts.length ? '일치' : '불일치',
      excerpts: excerpts.length,
      matched,
      titleCheck: title,
      dateCheck: date,
      bodyHash: sha(body),
    });
  }
  return res;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function main() {
  const root = process.cwd();
  const cacheDir = resolve(arg('--cache') ?? process.env.ATLAS_ARTICLE_CACHE ?? join(root, '.cache', 'articles'));
  const rel = relative(root, cacheDir);
  const inside = rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
  if (inside && !rel.startsWith('.cache')) {
    console.error('verify:sources: the article copies must stay outside the repository or under .cache/ (git-ignored)');
    process.exit(2);
  }
  const group = JSON.parse(readFileSync(join(root, 'data', 'groups', 'daewoo.json'), 'utf8')) as Obj;
  const read = (id: string): CachedPage | null => {
    for (const n of cacheNames(id)) {
      const f = join(cacheDir, n);
      if (existsSync(f)) return JSON.parse(readFileSync(f, 'utf8')) as CachedPage;
    }
    return null;
  };
  const r = verifyGroup(group, read);
  const bad = r.records.filter((x) => x.excerptCheck !== '일치');
  console.log(`verify:sources: copies ${existsSync(cacheDir) ? 'folder found' : 'folder not found'}`);
  console.log(
    `  compared ${r.records.length} (일치 ${r.records.length - bad.length}, 불일치 ${bad.length}) · no copy ${r.noCopy.length} · ` +
      `other outlets held back ${r.heldBack.length} (private copy needed) · no excerpt ${r.noExcerpt.length}`,
  );
  for (const x of bad) console.log(`  불일치 ${x.id}: ${x.matched}/${x.excerpts} excerpts found`);
  for (const x of r.records.filter((y) => y.titleCheck === '불일치' || y.dateCheck === '불일치')) console.log(`  check ${x.id}: title ${x.titleCheck}, date ${x.dateCheck}`);
  if (process.argv.includes('--write')) {
    const out = resolve(arg('--out') ?? join(root, 'data', 'verification', 'sources.json'));
    if (!r.records.length) {
      console.log('  nothing compared; no file written');
    } else {
      mkdirSync(dirname(out), { recursive: true });
      const file = { schemaVersion: 1, checkedAt: new Date().toISOString().slice(0, 10), rule: 'excerpt found verbatim after NFC and whitespace collapse', records: r.records };
      writeFileSync(out, JSON.stringify(file, null, 2) + '\n');
      console.log(`  wrote ${relative(root, out) || out} (${r.records.length} records, no excerpt text)`);
    }
  }
  if (process.argv.includes('--strict') && (bad.length || r.noCopy.length)) process.exit(1);
}

if (process.argv[1] && /verify-sources/.test(process.argv[1])) main();
