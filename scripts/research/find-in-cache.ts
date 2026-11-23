/**
 * Research helper: print sentences from cached article bodies that match a pattern.
 *
 *   npx tsx scripts/research/find-in-cache.ts "<id>:<regex>" ["<id>:<regex>" ...]
 *   npx tsx scripts/research/find-in-cache.ts "<id>:@tail"     # last 160 characters (byline)
 *
 * Output: id | matching sentence (whitespace-collapsed). Read-only; uses .cache/articles.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

function sentences(body: string): string[] {
  return body
    .split(/(?<=[.?!。])\s+|(?<=다\.)|(?<=다\s)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

for (const arg of process.argv.slice(2)) {
  const sep = arg.indexOf(':');
  const id = arg.slice(0, sep);
  const pattern = arg.slice(sep + 1);
  const file = join(process.cwd(), '.cache', 'articles', `${id}.json`);
  if (!existsSync(file)) {
    console.log(`${id} | (not cached)`);
    continue;
  }
  const rec = JSON.parse(readFileSync(file, 'utf8')) as { body: string };
  if (pattern === '@tail') {
    console.log(`${id} | …${rec.body.slice(-160)}`);
    continue;
  }
  if (pattern === '@head') {
    console.log(`${id} | ${rec.body.slice(0, 400)}…`);
    continue;
  }
  const re = new RegExp(pattern);
  const hits = sentences(rec.body).filter((s) => re.test(s));
  if (hits.length === 0) console.log(`${id} | (no match for /${pattern}/)`);
  for (const h of hits.slice(0, 4)) console.log(`${id} | ${h}`);
}
