/**
 * 사람 검수 기록 도구. 팀 규칙: 결과마다 만든 사람이 아닌 팀원이 24시간 안에 검수한다.
 * 검수 결과는 저장소 밖 비공개 폴더(<ATLAS_PRIVATE_DIR>/data/reviews.json, 권한 600)에만 쓴다.
 * 이 도구는 판정을 대신 내리지 않는다. 사람이 입력한 판정만 기록한다.
 *
 *   npm run review -- summary
 *   npm run review -- pending [개수]                 # 검수 안 된 사건(날짜·제목·근거 ID)
 *   npm run review -- show <사건ID>                  # 사건과 근거 발췌
 *   npm run review -- add <사건ID> <approve|fix|reject> --by <이름> [--note "메모"]
 */
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import raw from '@/data/groups/daewoo.json';
import usRaw from '@/data/global/us-corpus.json';
import type { RawLineageGroup } from '@/lib/types';
import type { ArchiveEvent, Review, SourceDoc, Verdict } from '@/lib/archive/archive-types';

export const VERDICTS: Verdict[] = ['approve', 'fix', 'reject'];

export interface ReviewFile {
  schemaVersion: 1;
  reviews: Review[];
}

export function readReviews(dir: string): ReviewFile {
  const f = join(dir, 'data', 'reviews.json');
  return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as ReviewFile) : { schemaVersion: 1, reviews: [] };
}

export function writeReviews(dir: string, r: ReviewFile): void {
  const f = join(dir, 'data', 'reviews.json');
  writeFileSync(f, JSON.stringify(r, null, 2) + '\n', { mode: 0o600 });
  chmodSync(f, 0o600);
}

/** 검수할 수 있는 모든 사건 ID → 사건(비공개 리서치 + 공개 대우 + 미국) */
export function allEvents(dir: string): Map<string, { e: Pick<ArchiveEvent, 'id' | 'date' | 'title' | 'sources'>; origin: string }> {
  const out = new Map<string, { e: Pick<ArchiveEvent, 'id' | 'date' | 'title' | 'sources'>; origin: string }>();
  const g = raw as unknown as RawLineageGroup;
  for (const e of g.events) out.set(e.id, { e: { id: e.id, date: e.date, title: { ko: e.title.ko, en: e.title.en }, sources: e.sources ?? [] }, origin: 'public' });
  for (const c of (usRaw as { companies: { events: ArchiveEvent[] }[] }).companies) for (const e of c.events) out.set(e.id, { e, origin: 'us' });
  const pf = join(dir, 'data', 'events.json');
  if (existsSync(pf)) for (const e of JSON.parse(readFileSync(pf, 'utf8')) as ArchiveEvent[]) out.set(e.id, { e, origin: 'private' });
  return out;
}

export function addReview(dir: string, eventId: string, verdict: string, by: string, note: string | null, now = new Date()): Review {
  if (!VERDICTS.includes(verdict as Verdict)) throw new Error(`verdict must be one of ${VERDICTS.join('|')}`);
  if (!by.trim()) throw new Error('--by <reviewer name> is required');
  if (!allEvents(dir).has(eventId)) throw new Error(`unknown event id`);
  const r: Review = { event_id: eventId, verdict: verdict as Verdict, reviewer: by.trim(), reviewed_at: now.toISOString(), note: note?.trim() || null };
  const file = readReviews(dir);
  file.reviews.push(r);
  writeReviews(dir, file);
  return r;
}

export function summary(dir: string) {
  const events = allEvents(dir);
  const latest = new Map<string, Review>();
  for (const r of [...readReviews(dir).reviews].sort((a, b) => a.reviewed_at.localeCompare(b.reviewed_at))) latest.set(r.event_id, r);
  const count = { approve: 0, fix: 0, reject: 0 };
  for (const r of latest.values()) count[r.verdict]++;
  const byOrigin: Record<string, { total: number; reviewed: number }> = {};
  for (const [id, { origin }] of events) {
    byOrigin[origin] ??= { total: 0, reviewed: 0 };
    byOrigin[origin]!.total++;
    if (latest.has(id)) byOrigin[origin]!.reviewed++;
  }
  return { events: events.size, reviewed: latest.size, ...count, byOrigin };
}

function arg(name: string, argv: string[]): string | null {
  const i = argv.indexOf(name);
  return i >= 0 ? (argv[i + 1] ?? null) : null;
}

if (process.argv[1] && /tools[\\/]review/.test(process.argv[1])) {
  const dir = process.env.ATLAS_PRIVATE_DIR;
  if (!dir || !existsSync(join(dir, 'data'))) {
    console.error('ATLAS_PRIVATE_DIR is required (reviews are stored outside the repository)');
    process.exit(2);
  }
  const [cmd, ...rest] = process.argv.slice(2);
  try {
    if (cmd === 'summary' || !cmd) {
      console.log(JSON.stringify(summary(dir), null, 2));
    } else if (cmd === 'pending') {
      const n = Number(rest[0] ?? 20);
      const done = new Set(readReviews(dir).reviews.map((r) => r.event_id));
      const list = [...allEvents(dir).values()].filter((x) => !done.has(x.e.id)).slice(0, n);
      for (const { e, origin } of list) console.log(`${e.id}\t${origin}\t${e.date}\t${e.title.ko}\t[${e.sources.map((s) => s.doc_id).join(', ')}]`);
    } else if (cmd === 'show') {
      const x = allEvents(dir).get(rest[0] ?? '');
      if (!x) throw new Error('unknown event id');
      const srcFile = join(dir, 'data', 'sources.json');
      const docs = new Map<string, SourceDoc>(existsSync(srcFile) ? (JSON.parse(readFileSync(srcFile, 'utf8')) as SourceDoc[]).map((s) => [s.doc_id, s]) : []);
      console.log(`${x.e.id} (${x.origin}) ${x.e.date}\n${x.e.title.ko}`);
      for (const s of x.e.sources) console.log(`- ${s.doc_id} ${s.url ?? ''}\n  ${s.quote ?? docs.get(s.doc_id)?.quote ?? '(발췌 없음)'}`);
    } else if (cmd === 'add') {
      const [id, verdict] = rest;
      const r = addReview(dir, id ?? '', verdict ?? '', arg('--by', rest) ?? '', arg('--note', rest));
      console.log(`recorded: ${r.event_id} ${r.verdict} by ${r.reviewer} at ${r.reviewed_at}`);
    } else {
      console.log('usage: summary | pending [n] | show <id> | add <id> <approve|fix|reject> --by <name> [--note text]');
    }
  } catch (e) {
    console.error(String((e as Error).message));
    process.exit(1);
  }
}
