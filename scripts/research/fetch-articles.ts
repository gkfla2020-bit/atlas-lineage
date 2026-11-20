/**
 * Research helper: fetch Seoul Economic Daily article pages by ID and cache the parsed
 * record in .cache/articles/<id>.json (git-ignored: full texts must not be committed).
 *
 *   npx tsx scripts/research/fetch-articles.ts 10099961 10095095 ...
 *
 * Prints one summary line per article: id | KST date | wire | author | title.
 * Polite: one request per second, read-only GET.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArticlePage } from '../../lib/sources/article-page';

// Accepts www.sedaily.com article IDs, or Naver News copies of Seoul Economic Daily stories
// (press code 011), e.g. https://n.news.naver.com/mnews/article/011/0002294063
const args = process.argv.slice(2);
const ids = args.filter((a) => /^\d{6,10}$/.test(a) || /^https:\/\/n\.news\.naver\.com\/mnews\/article\/011\/\d+$/.test(a));
if (ids.length === 0) {
  console.error('usage: tsx scripts/research/fetch-articles.ts <id|naver-url> [...]');
  process.exit(2);
}

const dir = join(process.cwd(), '.cache', 'articles');
mkdirSync(dir, { recursive: true });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

for (const arg of ids) {
  const isNaver = arg.startsWith('https://');
  const url = isNaver ? arg : `https://www.sedaily.com/article/${arg}`;
  const id = isNaver ? `naver-011-${arg.split('/').pop()}` : arg;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (ATLAS Lineage source check)' } });
    const html = await res.text();
    const page = parseArticlePage(url, html);
    writeFileSync(join(dir, `${id}.json`), JSON.stringify({ status: res.status, ...page }, null, 2), 'utf8');
    console.log(
      [id, res.status, page.publishedAtKst ?? '?', page.wire ?? 'staff', page.author ?? '-', page.title ?? '?'].join(' | '),
    );
  } catch (err) {
    console.log(`${id} | ERROR | ${(err as Error).message}`);
  }
  await sleep(1000);
}
