/**
 * 서울경제 기사 전문 받기(2026-11-30, 하림님: 전문 표시 결재 · 「앱에만」 · 연합 3건 제외).
 *
 * - 대상: data/groups/daewoo.json의 출처 중 서울경제가 쓴 것(국문 기사 · 영문판 · 마켓시그널 공시). 통신사 전재(wire)는 뺀다.
 * - 요청 사이 1.5초 이상(사이트 한도: 한 IP가 5분에 500회 넘으면 약 15분 차단). 이미 받은 페이지는 다시 받지 않는다(--refresh로 다시).
 * - 원본 HTML: .cache/pages/<id>.html · verify:sources용 사본: .cache/articles/<id>.json (둘 다 git 무시)
 * - 앱이 읽는 전문: frontend/public/fulltext/<id>.json (git 무시). 저장소에는 들어가지 않고, 빌드한 앱(배포 사이트)에만 들어간다.
 *
 *   npx tsx tools/fetch-fulltext.ts          # 받기 + 만들기
 *   npx tsx tools/fetch-fulltext.ts --build  # 받은 것만으로 다시 만들기(네트워크 안 씀)
 */
import { EN_INDEX, SHOWN_PER_COMPANY, articlesFor, enArticleKey } from '../lib/archive/en-articles';
import { EN_TOPICS } from '../lib/archive/en-topics';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { decodeEntities, parseArticlePage } from '../lib/sources/article-page';

const ROOT = process.cwd();
const PAGES = resolve(ROOT, '.cache/pages');
const ARTICLES = resolve(ROOT, '.cache/articles');
const OUT = resolve(ROOT, 'frontend/public/fulltext');
const UA = 'ATLAS-Lineage (Kiroween 2026 prototype, Seoul Economic Daily)';
const GAP_MS = 2000; // 운영 사이트(en.sedaily.com)에 요청을 몰지 않는다: 2초에 1건

export const RIGHTS = {
  en: 'Full text © Seoul Economic Daily, shown in this app with its approval. Not part of the open-source repository.',
  ko: '전문 © 서울경제신문. 서울경제신문 결재로 이 앱에서만 보여 줍니다. 오픈소스 저장소에는 없습니다.',
};

/** 본문 상자: 국문 기사 · 영문판 · 마켓시그널 공시 순으로 찾는다. */
const CONTAINERS = [/<div id="article-body"[^>]*>/, /<div class="prose[^"]*article-content"[^>]*>/, /<div[^>]*itemprop="articleBody"[^>]*>/, /<div class="disclosure-info-table"[^>]*>/];

/** 여는 태그부터 짝이 맞는 닫는 태그까지. */
export function block(html: string, marker: RegExp): string | null {
  const m = marker.exec(html);
  if (!m) return null;
  const tag = /^<(\w+)/.exec(m[0])![1]!;
  const re = new RegExp(`<${tag}\\b|</${tag}>`, 'gi');
  re.lastIndex = m.index;
  let depth = 0;
  let x: RegExpExecArray | null;
  while ((x = re.exec(html))) {
    depth += x[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return html.slice(m.index, re.lastIndex);
  }
  return html.slice(m.index);
}

/** 본문 HTML → 문단 목록(사진 설명·버튼·스크립트 제외). */
export function paragraphsOf(h: string): string[] {
  return decodeEntities(
    h
      .replace(/<(script|style|figure|figcaption|button|aside|noscript)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>|<\/tr>|<\/h\d>/gi, '\n')
      // 글자 사이 태그(링크·강조)는 띄어쓰기 없이 잇는다(예: 위니아(<a>071460</a>)전자). 나머지는 공백.
      .replace(/<\/?(a|span|strong|b|em|i|u|sup|sub|mark)\b[^>]*>/gi, '')
      .replace(/<[^>]+>/g, ' '),
  )
    .split('\n')
    .map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim())
    .filter(Boolean);
}

export function extract(html: string): string[] {
  for (const c of CONTAINERS) {
    const b = block(html, c);
    if (b) {
      const p = paragraphsOf(b);
      if (p.join('').length > 20) return p;
    }
  }
  return [];
}

interface Src { id: string; url: string; title: string; publishedAt: string; byline: string | null; wire?: string | null; lang: string }

async function main() {
  const buildOnly = process.argv.includes('--build');
  const refresh = process.argv.includes('--refresh');
  for (const d of [PAGES, ARTICLES, OUT]) mkdirSync(d, { recursive: true });
  const group = JSON.parse(readFileSync(resolve(ROOT, 'data/groups/daewoo.json'), 'utf8')) as { sources: Src[] };
  const archive = group.sources.filter((s) => !s.wire && /^https:\/\/(www|en)\.sedaily\.com\//.test(s.url));
  // 터미널 NEWS·PATH가 보여 주는 영문판 기사(회사별 최근 SHOWN_PER_COMPANY건)도 받는다. 제목은 받은 페이지에서.
  const shown = new Map<string, Src>();
  for (const t of EN_TOPICS) {
    if (!t.company) continue;
    for (const a of articlesFor(t.company, SHOWN_PER_COMPANY)) {
      if (!archive.some((x) => x.url === a.url)) shown.set(a.url, { id: enArticleKey(a.url), url: a.url, title: '', publishedAt: a.publishedAt ?? '', byline: null, lang: 'en' });
    }
  }
  const targets = [...archive, ...shown.values()];
  console.log(`archive sources ${archive.length} + articles shown in NEWS/PATH ${shown.size} (of ${EN_INDEX.items.length} in the sitemap index)`);
  let last = 0;
  let fetched = 0;
  const report = { written: 0, empty: [] as string[], failed: [] as string[] };
  for (const s of targets) {
    const page = join(PAGES, `${s.id}.html`);
    if (!buildOnly && (refresh || !existsSync(page))) {
      const wait = last + GAP_MS - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
      try {
        const res = await fetch(s.url, { headers: { 'User-Agent': UA } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        writeFileSync(page, await res.text());
        fetched++;
      } catch (e) {
        report.failed.push(`${s.id}: ${(e as Error).message}`);
        continue;
      }
    }
    if (!existsSync(page)) continue;
    const html = readFileSync(page, 'utf8');
    const paragraphs = extract(html);
    if (!paragraphs.length) {
      report.empty.push(s.id);
      continue;
    }
    const meta = parseArticlePage(s.url, html);
    const body = paragraphs.join(' ');
    writeFileSync(join(ARTICLES, `${s.id}.json`), JSON.stringify({ status: 200, url: s.url, title: meta.title ?? s.title, publishedAtKst: meta.publishedAtKst ?? s.publishedAt, body }, null, 2));
    writeFileSync(
      join(OUT, `${s.id}.json`),
      JSON.stringify({ id: s.id, url: s.url, title: s.title || meta.title || '', publishedAt: s.publishedAt || meta.publishedAtKst || '', byline: s.byline, lang: s.lang, paragraphs, chars: [...body].length, retrievedAt: new Date().toISOString().slice(0, 10), rights: RIGHTS }) + '\n',
    );
    report.written++;
  }
  // 더 이상 화면에 나오지 않는 기사 파일은 지운다(앱에 들어가는 것 = 터미널이 보여 주는 것).
  const keep = new Set(targets.map((t) => `${t.id}.json`));
  let pruned = 0;
  for (const f of readdirSync(OUT)) if (f.endsWith('.json') && !keep.has(f)) { unlinkSync(join(OUT, f)); pruned++; }
  if (pruned) console.log(`removed ${pruned} full-text files no longer listed`);
  console.log(`targets ${targets.length} (wire stories left out: ${group.sources.filter((s) => s.wire).length}) · fetched now ${fetched} · full texts written ${report.written} -> frontend/public/fulltext/`);
  if (report.empty.length) console.log(`no body found: ${report.empty.join(', ')}`);
  if (report.failed.length) console.log(`failed: ${report.failed.join('; ')}`);
}

if (process.argv[1] && /fetch-fulltext/.test(process.argv[1])) void main();
