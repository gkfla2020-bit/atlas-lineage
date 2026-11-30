/**
 * 서울경제 영문판 공개 사이트맵에서 확인한 기사(data/sources/en-sedaily-index.json, tools/collect-en-sitemap.ts가 만든다).
 * 사이트맵에 있는 주소만 쓴다. 제목은 사이트맵(news:title)에 있을 때만 보여 주고, 없으면 주소를 그대로 보여 준다.
 * en.sedaily.com 과의 직접 연동은 아직 없다: "Planned integration".
 */
import index from '@/data/sources/en-sedaily-index.json';
import { topicById } from './en-topics';

export interface EnArticle {
  url: string;
  title: string | null;
  publishedAt: string | null;
  dateBasis: string | null;
  urlDate: string | null;
  topics: string[];
}

export const EN_INDEX = index as unknown as { checkedAt: string; totalEntries: number; sources: string[]; items: EnArticle[] };
export const EN_PLANNED = { en: 'en.sedaily.com: Planned integration', ko: 'en.sedaily.com 연동: Planned integration(예정)' };
const URLS = new Set(EN_INDEX.items.map((i) => i.url));

/** 그 회사(앱의 회사 key)의 이름이 제목·주소에 있는 기사, 최근 것부터. */
export function articlesFor(companyKey: string, limit = 5): EnArticle[] {
  return EN_INDEX.items.filter((i) => i.topics.some((t) => topicById.get(t)?.company === companyKey)).slice(0, limit);
}
export function countFor(companyKey: string): number {
  return EN_INDEX.items.filter((i) => i.topics.some((t) => topicById.get(t)?.company === companyKey)).length;
}
/** 주소가 사이트맵 색인에 있는가(화면에 내는 en.sedaily.com 기사 주소의 검사용). */
export const inSitemapIndex = (url: string) => URLS.has(url);
/** 제목이 없으면 주소의 경로(/섹션/yyyy/mm/dd/슬러그)를 그대로. 제목을 지어내지 않는다. */
export const articleLabel = (a: EnArticle) => a.title ?? a.url.replace(/^https:\/\/en\.sedaily\.com/, '');

/** 영문판 기사 전문 파일 이름(frontend/public/fulltext/<key>.json): 주소 경로를 소문자·하이픈으로. */
export const enArticleKey = (url: string) => 'en-' + url.replace(/^https:\/\/en\.sedaily\.com\//, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** NEWS · PATH가 터미널에 보여 주는 기사(회사별 최근 n건). 전문을 받는 범위도 이것과 같다. */
export const SHOWN_PER_COMPANY = 8;
