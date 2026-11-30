import { describe, expect, it } from 'vitest';
import { publicRepo, run } from './helpers';

describe('TRACE <count>', () => {
  it('TRACE 37: 37 rows, basis line, unverified cells, split into [N]/[P] pages', () => {
    const r = run('TRACE 37');
    expect(r.transcript).toContain('기준: 공정위 1998-04-15 대규모기업집단 지정(04-16 게시), 대우 37개사');
    expect(r.result.text.match(/^ {2}\d{2} {3}/gm)).toHaveLength(37);
    expect(r.result.text).toContain('미확인');
    expect(r.result.pages).toBeGreaterThan(1);
    expect(r.screen).toContain('[N]다음');
    expect(r.transcript).toMatchSnapshot();
  });

  it('TRACE 41: same 37-company list plus the 41 note', () => {
    const r37 = run('TRACE 37');
    const r41 = run('TRACE 41');
    expect(r41.result.text).toContain("'41개사'");
    expect(r41.result.text.match(/^ {2}\d{2} {3}/gm)).toHaveLength(37);
    const rows = (t: string) => t.split('\n').filter((l) => /^ {2}\d{2} {3}/.test(l));
    expect(rows(r41.result.text)).toEqual(rows(r37.result.text));
    expect(r41.transcript).toMatchSnapshot();
  });

  it('TRACE 9999: 미수록 with the list of sources checked', () => {
    const r = run('TRACE 9999');
    expect(r.result.text).toContain('미수록');
    expect(r.result.text).toContain('확인한 출처');
    expect(r.result.text).toContain('FIX-SRC-0001');
    expect(r.result.text).toContain('sed-12499840');
    expect(r.screen).toMatchSnapshot();
  });

  it.each(['TRACE 0', 'TRACE -1', 'TRACE 37.5', 'TRACE 999999999999', 'TRACE 9999999999999999'])('%s: boundary values answer 미수록', (cmd) => {
    const r = run(cmd);
    expect(r.result.text).toContain('미수록');
    expect(r.result.text).not.toContain('SYSTEM ERROR');
  });

  it('lower-case trace 37 equals TRACE 37', () => {
    expect(run('trace 37').result.text).toBe(run('TRACE 37').result.text);
  });

  it('TRACE 6 (an old company number) points to LINEAGE #6', () => {
    expect(run('TRACE 6').result.text).toContain('LINEAGE #6');
  });

  it('public data only: TRACE 37 lists the companies the archive traces, with no error wording', () => {
    const r = run('TRACE 37', { repo: publicRepo });
    expect(r.result.text).toContain('37곳 전체 명단은 이 공개판에 넣지 않았습니다');
    expect(r.result.text).not.toMatch(/미연결|not connected/);
    expect(r.result.text.match(/^ {2}\d{2} {3}/gm)).toHaveLength(18);
    expect(r.result.text).toContain('한화오션');
    expect(r.result.text).toContain('sed-12499840');
    expect(r.screen).toMatchSnapshot();
  });

  it('English TRACE 41 (public only)', () => {
    expect(run('TRACE 41', { repo: publicRepo, lang: 'en' }).screen).toMatchSnapshot();
  });
});
