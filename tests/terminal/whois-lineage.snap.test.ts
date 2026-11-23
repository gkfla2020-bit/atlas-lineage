import { describe, expect, it } from 'vitest';
import { run } from './helpers';

describe('WHOIS', () => {
  it('대우조선해양 → 한화오션 with at least one evidence doc ID', () => {
    const r = run('WHOIS 대우조선해양');
    expect(r.result.text).toContain('한화오션');
    expect(r.result.text).toMatch(/근거\s+\S+/);
    expect(r.screen).toMatchSnapshot();
  });

  it('English alias finds the same company', () => {
    const a = run('WHOIS DSME', { lang: 'en' });
    expect(a.result.text).toContain('Hanwha Ocean');
    expect(a.screen).toMatchSnapshot();
  });

  it('unknown name: 미수록 + suggestions, no exception', () => {
    const r = run('WHOIS 존재하지않는회사');
    expect(r.result.text).toContain('미수록');
    expect(r.screen).toMatchSnapshot();
  });

  it('ambiguous name lists candidates', () => {
    const r = run('WHOIS 가상계열사');
    expect(r.result.text).toContain('여러 회사가 해당합니다');
    expect(r.screen).toMatchSnapshot();
  });

  it('company with no verified 2026 state shows 미확인 and the gap ID', () => {
    const r = run('WHOIS 대우캐피탈');
    expect(r.result.text).toContain('미확인');
    expect(r.result.text).toContain('gap-succ-daewoo-capital');
  });

  it('roster-only company uses the private status and labels it', () => {
    const r = run('WHOIS 가상계열사 04');
    expect(r.result.text).toContain('존속 / 가상그룹');
    expect(r.result.text).toContain('FIX-SRC-0002');
  });
});

describe('LINEAGE', () => {
  it('대우중공업: split tree with child branches to 2026', () => {
    const r = run('LINEAGE 대우중공업');
    expect(r.result.text).toContain('갈래 :: 대우조선해양');
    expect(r.result.text).toContain('2026 한화오션');
    expect(r.transcript).toMatchSnapshot();
  });

  it('㈜대우 via #1 includes private records with 열람·검수 전 label', () => {
    const r = run('LINEAGE #1');
    expect(r.result.text).toContain('리서치 기록 (1건, 로컬 전용)');
    expect(r.result.text).toContain('열람·검수 전');
    expect(r.transcript).toMatchSnapshot();
  });

  it('long company name wraps inside 80 columns', () => {
    const r = run('LINEAGE 가상장기명칭종합상사');
    for (const line of r.transcript.split('\n')) expect([...line].length).toBeLessThanOrEqual(80);
    expect(r.screen).toMatchSnapshot();
  });

  it('LINEAGE #99 is out of range: 미수록', () => {
    const r = run('LINEAGE #99');
    expect(r.result.text).toContain('미수록');
    expect(r.result.text).toContain('#1-#18');
  });

  it('roster company with an unverified event shows 미확인', () => {
    const r = run('LINEAGE 가상계열사 04');
    expect(r.result.text).toContain('[FIX-SRC-0004] 미확인');
    expect(r.screen).toMatchSnapshot();
  });
});
