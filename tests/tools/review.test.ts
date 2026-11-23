import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addReview, readReviews, summary } from '@/tools/review';
import { createRepo } from '@/lib/archive/repo';
import { daewoo } from '@/lib/archive/load';
import { TerminalSession } from '@/lib/terminal/session';
import { FIXTURE } from '../fixtures/private-archive.fixture';

function dir() {
  const d = mkdtempSync(join(tmpdir(), 'atlas-review-'));
  mkdirSync(join(d, 'data'));
  writeFileSync(join(d, 'data', 'events.json'), JSON.stringify(FIXTURE.events));
  return d;
}

describe('review ledger (human verdicts only)', () => {
  it('records a verdict with reviewer and time; file is private (600)', () => {
    const d = dir();
    const r = addReview(d, 'FIX-EVT-0001', 'approve', '검수자', '원문 대조 일치', new Date('2026-11-24T01:00:00Z'));
    expect(r).toMatchObject({ event_id: 'FIX-EVT-0001', verdict: 'approve', reviewer: '검수자' });
    expect(readReviews(d).reviews).toHaveLength(1);
    expect(statSync(join(d, 'data', 'reviews.json')).mode & 0o777).toBe(0o600);
  });
  it('refuses a missing reviewer, an unknown verdict or an unknown event', () => {
    const d = dir();
    expect(() => addReview(d, 'FIX-EVT-0001', 'approve', ' ', null)).toThrow(/--by/);
    expect(() => addReview(d, 'FIX-EVT-0001', 'ok', '검수자', null)).toThrow(/verdict/);
    expect(() => addReview(d, 'NO-SUCH', 'approve', '검수자', null)).toThrow(/unknown/);
  });
  it('summary counts the latest verdict per event across sources', () => {
    const d = dir();
    addReview(d, 'FIX-EVT-0001', 'fix', 'A', null, new Date('2026-11-24T01:00:00Z'));
    addReview(d, 'FIX-EVT-0001', 'approve', 'A', null, new Date('2026-11-24T02:00:00Z'));
    addReview(d, 'us-enron-2001-ch11', 'approve', 'B', null);
    const s = summary(d);
    expect(s).toMatchObject({ reviewed: 2, approve: 2, fix: 0 });
    expect(s.byOrigin.private).toEqual({ total: 3, reviewed: 1 });
  });
  it('reviewed events show the verdict in LINEAGE instead of "not yet reviewed"', () => {
    const repo = createRepo(daewoo, {
      ...FIXTURE,
      reviews: [
        { event_id: 'FIX-EVT-0001', verdict: 'approve', reviewer: 'A', reviewed_at: '2026-11-24T00:00:00Z', note: null },
        { event_id: 'FIX-EVT-0002', verdict: 'reject', reviewer: 'A', reviewed_at: '2026-11-24T00:00:00Z', note: null },
      ],
    });
    const s = new TerminalSession({ repo, lang: 'ko', fast: true });
    const t = s.run('LINEAGE 가상계열사 04').text;
    expect(t).toContain('[FIX-SRC-0002] 검수 완료');
    expect(t).toContain('[FIX-SRC-0004] 검수: 기각');
  });
});
