/**
 * 비공개 데이터 읽기(서버·테스트 전용). 경로는 환경변수 ATLAS_PRIVATE_DIR로만 받는다.
 * 폴더나 파일이 없으면 null을 돌려준다. 앱은 그때 공개 데이터만으로 동작한다.
 * 이 파일은 클라이언트 번들에 들어가면 안 된다(node:fs 사용).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PrivateArchive } from './archive-types';

export function privateDir(): string | null {
  const d = process.env.ATLAS_PRIVATE_DIR;
  return d && existsSync(join(d, 'data', 'events.json')) ? d : null;
}

export function loadPrivateArchive(dir: string | null = privateDir()): PrivateArchive | null {
  if (!dir) return null;
  try {
    const f = (n: string) => JSON.parse(readFileSync(join(dir, 'data', n), 'utf8'));
    return {
      roster: f('roster-ftc-1998-04.json'),
      events: f('events.json'),
      sources: f('sources.json'),
      report: f('import-report.json'),
      reviews: existsSync(join(dir, 'data', 'reviews.json')) ? (f('reviews.json').reviews ?? []) : [],
    };
  } catch {
    return null;
  }
}
