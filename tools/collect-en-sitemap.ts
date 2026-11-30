/**
 * 서울경제 영문판(en.sedaily.com) 공개 사이트맵 읽기(v4, 2026-11-29). 읽기 전용.
 *
 * 받는 것: https://en.sedaily.com/sitemap-index.xml 과 그 안에 적힌 하위 사이트맵(월별 · news-sitemap)뿐.
 * 기사 본문 페이지는 열지 않는다. 요청 사이 1.5초 이상(사이트 한도: 한 IP가 5분에 500회를 넘으면 약 15분 차단).
 * 받은 XML 원본은 git이 무시하는 .cache/en-sitemap/ 에만 둔다.
 *
 * 사용법:
 *   npx tsx tools/collect-en-sitemap.ts fetch      # 색인과 하위 사이트맵을 받아 캐시에 둔다(이미 있으면 건너뜀, --refresh로 다시)
 *   npx tsx tools/collect-en-sitemap.ts build      # 캐시만 읽어 data/sources/en-sedaily-index.json 을 만든다(네트워크 안 씀)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { EN_TOPICS, matchTopics } from '../lib/archive/en-topics';
import { parseArticlePage } from '../lib/sources/article-page';

export const INDEX_URL = 'https://en.sedaily.com/sitemap-index.xml';
export const NEWS_URL = 'https://en.sedaily.com/news-sitemap.xml';
const UA = 'ATLAS-Lineage sitemap reader (Kiroween 2026 prototype, read-only)';
const CACHE = resolve(process.cwd(), '.cache/en-sitemap');
const OUT = resolve(process.cwd(), 'data/sources/en-sedaily-index.json');
const GAP_MS = 1500;

export interface SitemapEntry {
  url: string;
  title: string | null;
  publishedAt: string | null;
  lastmod: string | null;
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .trim();
const tag = (block: string, name: string) => {
  const m = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(block);
  return m ? decode(m[1]!) : null;
};

/** <urlset>의 <url> 하나하나: loc · news:title · news:publication_date · lastmod. */
export function parseUrlset(xml: string): SitemapEntry[] {
  const out: SitemapEntry[] = [];
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const b = m[1]!;
    const url = tag(b, 'loc');
    if (!url || !/^https:\/\/en\.sedaily\.com\//.test(url)) continue;
    out.push({ url, title: tag(b, 'news:title'), publishedAt: tag(b, 'news:publication_date'), lastmod: tag(b, 'lastmod') });
  }
  return out;
}

/** <sitemapindex>의 하위 사이트맵 주소(en.sedaily.com만). */
export function parseIndex(xml: string): string[] {
  return [...xml.matchAll(/<sitemap>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/sitemap>/g)]
    .map((m) => decode(m[1]!))
    .filter((u) => /^https:\/\/en\.sedaily\.com\//.test(u));
}

const cacheName = (url: string) => url.replace(/^https:\/\/en\.sedaily\.com\//, '').replace(/[^A-Za-z0-9.-]/g, '_');

async function get(url: string, refresh: boolean, last: { t: number }): Promise<string> {
  const f = join(CACHE, cacheName(url));
  if (!refresh && existsSync(f)) return readFileSync(f, 'utf8');
  const wait = last.t + GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last.t = Date.now();
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/xml,text/xml' } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const body = await res.text();
  writeFileSync(f, body);
  console.log(`fetched ${url} (${body.length} chars)`);
  return body;
}

/** 캐시의 모든 urlset을 한 목록으로. 같은 주소는 제목·발행일이 있는 쪽을 남긴다. */
export function readCache(dir = CACHE): SitemapEntry[] {
  const byUrl = new Map<string, SitemapEntry>();
  for (const n of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
    for (const e of parseUrlset(readFileSync(join(dir, n), 'utf8'))) {
      const old = byUrl.get(e.url);
      byUrl.set(e.url, old ? { url: e.url, title: old.title ?? e.title, publishedAt: old.publishedAt ?? e.publishedAt, lastmod: old.lastmod ?? e.lastmod } : e);
    }
  }
  return [...byUrl.values()];
}

/** 주소의 /yyyy/mm/dd/ (발행일이 사이트맵에 없을 때 쓰는 날짜, 출처 표시에 'from URL'로 적는다). */
export const urlDate = (url: string) => /\/(\d{4})\/(\d{2})\/(\d{2})\//.exec(url)?.slice(1, 4).join('-') ?? null;

/** .cache/pages/<key>.html이 있으면 그 페이지의 기사 제목. */
export function pageTitle(url: string): string | null {
  const key = 'en-' + url.replace(/^https:\/\/en\.sedaily\.com\//, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const f = resolve(process.cwd(), '.cache/pages', `${key}.html`);
  if (!existsSync(f)) return null;
  const t = parseArticlePage(url, readFileSync(f, 'utf8')).title;
  return t && t.length <= 200 ? t : null;
}

export function buildIndex(entries: SitemapEntry[], checkedAt: string, archiveTitles: ReadonlyMap<string, string> = new Map()) {
  const items = entries
    .map((e) => ({ e, topics: matchTopics(`${e.title ?? ''} ${e.url}`) }))
    // 기사 주소(/섹션/yyyy/mm/dd/슬러그)만. /company/... 같은 회사 페이지는 기사가 아니다.
    .filter((x) => x.topics.length > 0 && urlDate(x.e.url) !== null)
    .map(({ e, topics }) => ({
      url: e.url,
      // 제목: 사이트맵(news:title), 없으면 아카이브(daewoo.json)가 이 주소를 인용하며 적은 제목,
      // 없으면 받아 둔 기사 페이지의 제목(tools/fetch-fulltext.ts, .cache/pages/).
      title: e.title ?? archiveTitles.get(e.url) ?? pageTitle(e.url),
      // 날짜: news:publication_date가 있으면 그것, 없으면 사이트맵의 lastmod(월별 사이트맵).
      publishedAt: (e.publishedAt ?? e.lastmod)?.slice(0, 10) ?? null,
      dateBasis: e.publishedAt ? 'news:publication_date' : e.lastmod ? 'lastmod' : null,
      urlDate: urlDate(e.url),
      topics,
    }))
    .sort((a, b) => (b.publishedAt ?? b.urlDate ?? '').localeCompare(a.publishedAt ?? a.urlDate ?? ''));
  return {
    note: 'Headlines and URLs read from the public sitemaps of en.sedaily.com (sitemap-index.xml and the child sitemaps it lists). No article page was opened; no article text is stored. Only entries whose headline or URL names a company or topic of this archive are kept. Headlines come from news:title (latest articles) or, for the articles the terminal lists, from the article page fetched for the full text; other entries have no headline here. Direct integration with en.sedaily.com: Planned integration.',
    sources: [INDEX_URL, NEWS_URL],
    checkedAt,
    totalEntries: entries.length,
    topics: EN_TOPICS.map((t) => t.id),
    items,
  };
}

async function main() {
  const [cmd = 'build', ...rest] = process.argv.slice(2);
  mkdirSync(CACHE, { recursive: true });
  if (cmd === 'fetch') {
    const refresh = rest.includes('--refresh');
    const last = { t: 0 };
    const children = parseIndex(await get(INDEX_URL, refresh, last));
    if (!children.includes(NEWS_URL)) children.push(NEWS_URL);
    for (const u of children) await get(u, refresh, last);
    console.log(`sitemaps ${children.length} in cache`);
    return;
  }
  if (cmd === 'build') {
    const entries = readCache();
    const group = JSON.parse(readFileSync(resolve(process.cwd(), 'data/groups/daewoo.json'), 'utf8')) as { sources: { id: string; url: string; title?: string }[] };
    const cited = group.sources.filter((x) => /^https:\/\/en\.sedaily\.com\//.test(x.url));
    const titles = new Map(cited.filter((x) => x.title && x.title.length <= 200).map((x) => [x.url, x.title!] as const));
    const idx: Record<string, unknown> = buildIndex(entries, new Date().toISOString().slice(0, 10), titles);
    // 아카이브(daewoo.json)가 인용한 en.sedaily.com 주소가 사이트맵에 있는지(가짜 주소 검사).
    const all = new Set(entries.map((e) => e.url));
    idx.archiveUrls = cited.map((x) => ({ id: x.id, url: x.url, inSitemap: all.has(x.url) }));
    mkdirSync(resolve(process.cwd(), 'data/sources'), { recursive: true });
    writeFileSync(OUT, JSON.stringify(idx, null, 2) + '\n');
    console.log(`entries ${entries.length}, kept ${(idx.items as unknown[]).length}, archive URLs ${cited.length} (missing ${cited.filter((x) => !all.has(x.url)).length}) -> data/sources/en-sedaily-index.json`);
    return;
  }
  console.error('usage: fetch [--refresh] | build');
  process.exit(2);
}

if (process.argv[1] && /collect-en-sitemap/.test(process.argv[1])) void main().catch((e) => { console.error(String(e)); process.exit(1); });
