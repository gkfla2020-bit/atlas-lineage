'use client';
/**
 * 브라우저 쪽 비공개 데이터 받기(로컬 dev 전용 /api/private-archive). 한 번만 요청하고 결과를 나눠 쓴다.
 * 배포본·외부 접속에서는 404 → null → 공개 데이터만으로 동작한다.
 */
import type { PrivateArchive } from './archive-types';
import { createRepo, PublicRepo, type ArchiveRepo } from './repo';
import { daewoo } from './load';

let pending: Promise<PrivateArchive | null> | null = null;
let repo: ArchiveRepo | null = null;

export function fetchPrivateArchive(): Promise<PrivateArchive | null> {
  if (!pending) {
    // production(빌드·배포본)에서는 서버 쪽 경로가 항상 404를 내므로 묻지 않는다(콘솔 오류 없이 공개 데이터만).
    if (process.env.NODE_ENV === 'production') return (pending = Promise.resolve(null));
    pending = fetch('/api/private-archive', { cache: 'no-store' })
      // a static host may answer unknown paths with index.html and status 200: only accept real JSON
      .then((r) => (r.ok && (r.headers.get('content-type') ?? '').includes('json') ? (r.json() as Promise<PrivateArchive>) : null))
      .catch(() => null);
  }
  return pending;
}

/** 비공개 데이터가 있으면 합친 저장소, 없으면 공개 저장소. */
export async function loadRepo(): Promise<ArchiveRepo> {
  if (repo) return repo;
  const p = await fetchPrivateArchive();
  repo = p ? createRepo(daewoo, p) : PublicRepo;
  return repo;
}
