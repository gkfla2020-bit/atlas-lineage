/**
 * 계열사 갈래의 데이터 모델(2026 화면, 터미널 STORY, botanical 모델이 함께 쓴다).
 * 계열사별로 오늘까지 이어졌는지를 아카이브 기록 그대로 분류한다:
 *   live  = 2026년에 법인이 있다고 확인됨
 *   last  = 마지막으로 확인된 이름만 있음
 *   ended = 청산으로 끝남
 *   gap   = 후계 기록 없음(지어낸 연결선은 만들지 않는다)
 */
import type { Lang } from '@/lib/types';
import { PublicRepo, type ArchiveRepo } from '@/lib/archive/repo';
import { summarizeAffiliate } from '@/lib/archive/summary';
import { eventById, events, L } from '@/lib/archive/load';
import { companyRef } from '@/lib/terminal/navigation';

export type State = 'live' | 'last' | 'ended' | 'gap';

export interface Branch {
  key: string;
  /** 터미널 명령에 쓰는 회사 참조(예: LINEAGE #6) */
  ref: string;
  state: State;
  /** 1998년 이름(짧게) */
  from: string;
  /** 오늘(또는 마지막 확인) 이름. 없으면 빈 문자열 */
  to: string;
  asOf: string | null;
  /** 이 계열사에 기록된 변화가 있는 해 */
  years: Set<string>;
}

export const STAGES: { year: string; prefer: string | null }[] = [
  { year: '1998', prefer: 'evt-1998-peak' },
  { year: '1999', prefer: 'evt-1999-08-26-workout' },
  { year: '2000', prefer: 'evt-2000-04-group-dissolved' },
  { year: '2005', prefer: 'evt-2005-04-29-doosan-infracore' },
  { year: '2023', prefer: 'evt-2023-05-23-hanwha-ocean' },
  { year: '2026', prefer: null },
];

export const STATE_ORDER: State[] = ['live', 'last', 'ended', 'gap'];

export const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function buildBranches(lang: Lang, repo: ArchiveRepo = PublicRepo, fromMax = 24): Branch[] {
  const out: Branch[] = [];
  for (const c of repo.companies()) {
    if (!c.affiliate) continue;
    const sum = summarizeAffiliate(c.affiliate, [], 0);
    const nowName = sum.now.name ? L(sum.now.name, lang) : null;
    let state: State = 'gap';
    if (sum.now.state === 'exists') state = 'live';
    else if (sum.now.state === 'gone') state = 'ended';
    else if (nowName) state = 'last';
    const raw = ((lang === 'ko' ? c.name_ko : c.name_en) ?? c.name_en ?? c.name_ko ?? c.key).replace(/\s*\(.*\)\s*$/, '');
    out.push({
      key: c.key,
      ref: companyRef(c),
      state,
      from: short(raw, fromMax),
      to: nowName ?? '',
      asOf: sum.now.asOf,
      years: new Set(c.affiliate.transitions.map((t) => t.date.slice(0, 4))),
    });
  }
  return out.sort((a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state));
}

export function countStates(branches: Branch[]): Record<State, number> {
  const c: Record<State, number> = { live: 0, last: 0, ended: 0, gap: 0 };
  for (const b of branches) c[b.state]++;
  return c;
}

export function stageEvent(year: string, prefer: string | null) {
  if (prefer && eventById.get(prefer)) return eventById.get(prefer)!;
  const inYear = events.filter((e) => e.date.startsWith(year));
  return inYear.find((e) => e.key) ?? inYear[0] ?? null;
}

/** 시간선에서 이 해를 고르면 밝게 보일 갈래인가(1998과 2026은 모두). */
export const isActive = (b: Branch, year: string) => year === '1998' || year === '2026' || b.years.has(year);
