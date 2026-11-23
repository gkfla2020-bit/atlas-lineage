import type { Lang } from '@/lib/types';
import { createRepo, PublicRepo, type ArchiveRepo } from '@/lib/archive/repo';
import { daewoo } from '@/lib/archive/load';
import { TerminalSession } from '@/lib/terminal/session';
import { FIXTURE } from '../fixtures/private-archive.fixture';

export const fixtureRepo: ArchiveRepo = createRepo(daewoo, FIXTURE);
export const publicRepo: ArchiveRepo = PublicRepo;

/** 새 세션에서 명령 하나를 실행하고 그리드 상태를 돌려준다(접속 장면 없음, 시각 고정). */
export function run(cmd: string, opts: { repo?: ArchiveRepo; lang?: Lang } = {}) {
  const s = new TerminalSession({ repo: opts.repo ?? fixtureRepo, lang: opts.lang ?? 'ko', now: () => 1_795_000_000_000 });
  s.prompt();
  const result = s.run(cmd);
  return { session: s, result, screen: s.grid.toText(), transcript: s.grid.transcript() };
}
