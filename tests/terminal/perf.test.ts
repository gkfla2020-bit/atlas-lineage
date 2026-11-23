/**
 * 응답 시간: 해석 + 실행 + ANSI 해석 + 그리드 반영(session.run)까지.
 * 기준: 명령마다 최대값 < 300ms. p95 < 50ms는 참고값으로 같이 본다.
 */
import { describe, expect, it } from 'vitest';
import { measure } from './perf-measure';
import { fixtureRepo, publicRepo } from './helpers';

describe('response time (300 ms budget, no spinner)', () => {
  it.each([
    ['public', publicRepo],
    ['fixture', fixtureRepo],
  ] as const)('%s repo: every command under 300 ms (max of 100 runs)', (label, repo) => {
    const rows = measure(repo);
    console.log(`PERF ${label} ${JSON.stringify(rows)}`);
    for (const r of rows) {
      expect(r.max, r.cmd).toBeLessThan(300);
      expect(r.p95, r.cmd).toBeLessThan(50);
    }
  });
});
