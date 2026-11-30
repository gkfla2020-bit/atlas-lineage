import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { buildBranches, countStates, isActive, STAGES, stageEvent } from '@/lib/story/model';

describe('story model (affiliate branches)', () => {
  const branches = buildBranches('en', PublicRepo);

  it('has one branch per public affiliate record (18)', () => {
    expect(branches).toHaveLength(18);
  });

  // 2026-11-29: 팀 검수 데이터(11/24, 2026년 귀착 8곳)를 합친 뒤의 수
  it('classifies branches as recorded: 12 live, 2 last verified, 2 ended, 2 gap', () => {
    expect(countStates(branches)).toEqual({ live: 12, last: 2, ended: 2, gap: 2 });
  });

  it('never draws a successor for a gap or an ended branch', () => {
    for (const b of branches.filter((x) => x.state === 'gap' || x.state === 'ended')) {
      expect(b.state === 'gap' ? b.to : '').toBe('');
    }
  });

  it('maps known affiliates to their recorded 2026 names', () => {
    const by = Object.fromEntries(branches.map((b) => [b.key, b]));
    expect(by['daewoo-international']).toMatchObject({ state: 'live', to: 'POSCO International' });
    expect(by['daewoo-shipbuilding']).toMatchObject({ state: 'live', to: 'Hanwha Ocean' });
    expect(by['daewoo-telecom']!.state).toBe('gap');
    expect(by['daewoo-corp']!.state).toBe('ended');
  });

  it('every stage has an event with a source article', () => {
    for (const s of STAGES) {
      const ev = stageEvent(s.year, s.prefer);
      expect(ev, s.year).not.toBeNull();
      expect(ev!.sourceArticle.title.length, s.year).toBeGreaterThan(0);
    }
  });

  it('1998 and 2026 show every branch; a middle year shows only branches with a change that year', () => {
    expect(branches.every((b) => isActive(b, '1998') && isActive(b, '2026'))).toBe(true);
    expect(branches.some((b) => !isActive(b, '1999'))).toBe(true);
  });
});
