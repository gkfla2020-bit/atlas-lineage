'use client';
/**
 * 서울경제 기사 전문 읽기(2026-11-30, 결재: 앱에서만 표시). 파일은 public/fulltext/<id>.json
 * (tools/fetch-fulltext.ts가 만든다, git 무시). 저장소를 그냥 클론한 곳에는 없으므로 없으면 null.
 * 통신사 전재(연합) 기사는 대상이 아니다.
 */
import type { Localized } from '@/lib/types';

export interface FullText {
  id: string;
  url: string;
  title: string;
  publishedAt: string;
  byline: string | null;
  lang: string;
  paragraphs: string[];
  chars: number;
  retrievedAt: string;
  rights: Localized;
}

const cache = new Map<string, Promise<FullText | null>>();

export function loadFullText(id: string): Promise<FullText | null> {
  if (!/^[a-z0-9-]+$/i.test(id)) return Promise.resolve(null);
  let p = cache.get(id);
  if (!p) {
    p = fetch(`/fulltext/${id}.json`, { cache: 'force-cache' })
      .then((r) => (r.ok ? (r.json() as Promise<FullText>) : null))
      .catch(() => null);
    cache.set(id, p);
  }
  return p;
}
