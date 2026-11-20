/**
 * Parse a Seoul Economic Daily article page (www.sedaily.com/article/<id> or
 * en.sedaily.com/...) into the fields the archive needs. Used by the research helper and
 * by `npm run verify:sources`. Pure function: HTML string in, record out.
 */

export interface ArticlePage {
  url: string;
  canonical: string | null;
  title: string | null;
  /** article:published_time as given (ISO with offset), plus the KST calendar date. */
  publishedTime: string | null;
  publishedAtKst: string | null;
  author: string | null;
  /** Body text with tags removed and whitespace collapsed. */
  body: string;
  /** true when the body carries a Yonhap dateline or tag ("(서울=연합뉴스)", "<연합>"). */
  wire: 'yonhap' | null;
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'",
  '&nbsp;': ' ', '&middot;': '·', '&hellip;': '…', '&lsquo;': '‘', '&rsquo;': '’',
  '&ldquo;': '“', '&rdquo;': '”',
};

export function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&[a-z]+;|&#39;/gi, (m) => ENTITIES[m.toLowerCase()] ?? m);
}

function meta(html: string, key: string): string | null {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`,
    'i',
  );
  const m = re.exec(html);
  const v = m?.[1] ?? m?.[2];
  return v ? decodeEntities(v).trim() : null;
}

function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function jsonLd(html: string): Record<string, unknown> | null {
  const m = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!m?.[1]) return null;
  try {
    // Some pages put raw line breaks inside JSON strings; normalise before parsing.
    return JSON.parse(m[1].replace(/[\r\n\t]+/g, ' ')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function authorName(ld: Record<string, unknown> | null): string | null {
  const a = ld?.author;
  const pick = (x: unknown): string | null =>
    x && typeof x === 'object' && typeof (x as { name?: unknown }).name === 'string'
      ? ((x as { name: string }).name.trim() || null)
      : typeof x === 'string'
        ? x.trim() || null
        : null;
  if (Array.isArray(a)) return a.map(pick).filter(Boolean).join(', ') || null;
  return pick(a);
}

/** ISO timestamp with offset → calendar date in KST (UTC+9). */
export function toKstDate(iso: string | null): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : null;
  return new Date(t + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export function parseArticlePage(url: string, html: string): ArticlePage {
  const ld = jsonLd(html);
  const canonicalMatch = /<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i.exec(html);
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const ldHeadline = typeof ld?.headline === 'string' ? decodeEntities(ld.headline).trim() : null;
  const naverTitle = /<h2[^>]*id=["']title_area["'][^>]*>([\s\S]*?)<\/h2>/i.exec(html);
  const title =
    ldHeadline ?? (naverTitle?.[1] ? stripTags(naverTitle[1]) : null) ?? (h1?.[1] ? stripTags(h1[1]) : null) ?? meta(html, 'og:title');
  // Naver News pages give the original input time as data-date-time="YYYY-MM-DD HH:MM:SS" (KST).
  const naverDate = /data-date-time=["'](\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})["']/.exec(html);
  const publishedTime =
    meta(html, 'article:published_time') ??
    (typeof ld?.datePublished === 'string' ? ld.datePublished : null) ??
    (naverDate ? `${naverDate[1]}T${naverDate[2]}+09:00` : null);

  // Body: from the article content container to the recommendation/copyright footer.
  let bodyHtml = html;
  const naverBody = html.search(/id=["']dic_area["']/i);
  const start = naverBody >= 0 ? naverBody : html.search(/class=["'][^"']*article-content[^"']*["']/i);
  if (start >= 0) bodyHtml = html.slice(start);
  const end = bodyHtml.search(/이 기사를 추천합니다|ⓒ\s*서울경제|Copyright\s*©|<footer/i);
  if (end > 0) bodyHtml = bodyHtml.slice(0, end);
  const body = stripTags(bodyHtml.replace(/^[^>]*>/, ''));

  const wire = /\(서울=연합뉴스\)|<연합>|＜연합＞|\(연합뉴스\)|연합뉴스\)\s*[가-힣]{2,4}\s*기자/.test(body)
    ? 'yonhap'
    : null;

  return {
    url,
    canonical: canonicalMatch?.[1] ?? null,
    title,
    publishedTime,
    publishedAtKst: toKstDate(publishedTime),
    author: authorName(ld),
    body,
    wire,
  };
}

/** Normalise text for excerpt matching: unify quotes, collapse whitespace. */
export function normalizeForMatch(text: string): string {
  return decodeEntities(text)
    .normalize('NFKC')
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, '')
    .toLowerCase();
}
