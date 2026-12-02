import { describe, expect, it } from 'vitest';
import { companySummary } from '@/lib/terminal/commands';
import { fixtureRepo, publicRepo, run } from './helpers';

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
    const r = run('WHOIS 대우자동차판매');
    expect(r.result.text).toContain('미확인');
    expect(r.result.text).toContain('gap-succ-daewoo-motor-sales');
  });

  it('roster-only company uses the private status and labels it', () => {
    const r = run('WHOIS 가상계열사 04');
    expect(r.result.text).toContain('존속 / 가상그룹');
    expect(r.result.text).toContain('FIX-SRC-0002');
  });
});
/** WHOIS 출력에서 '연도별 흐름' 아래 줄만 */
function flowLines(text: string) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.includes('연도별 흐름') || l.includes('YEAR BY YEAR'));
  if (start < 0) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => l.startsWith('  [법인] 회사 자체') || l.startsWith('  [ENTITY] company'));
  return rest.slice(0, end < 0 ? rest.length : end);
}
describe('WHOIS year-by-year flow', () => {
  it('대우조선해양: company info, then one line per year from 1999 to 2026', () => {
    const r = run('WHOIS 대우조선해양');
    const flow = flowLines(r.result.text);
    // 워크아웃 졸업은 연도만(2026-11-24 검수 항목 b: 1차 인쇄 원문이 없으면 연도)
    // [참고] lines are recorded events that are not a change (a status report, an approval); the summary counts them in "사건 N건"
    expect(flow.map((l) => l.slice(2, 14).trim())).toEqual(['1999', '2000', '2001', '2015', '2019-12-10', '2023-04-27', '2023-05-23', '2026']);
    expect(flow[4]).toContain('[참고]');
    expect(flow[6]).toContain('[법인] 인수 -> 한화그룹 *손바뀜');
    expect(flow[7]).toContain('한화오션 / 한화그룹 · 현재 (2026-10-05 기준)');
    // 회사 정보는 흐름보다 위에 그대로 있다
    expect(r.result.text.indexOf('기준        현재')).toBeLessThan(r.result.text.indexOf('연도별 흐름'));
    expect(r.screen).toMatchSnapshot();
  });
  it('대우중공업: branches show where each business went', () => {
    const flow = flowLines(run('WHOIS 대우중공업').result.text).join('\n');
    expect(flow).toContain('[사업] 갈래 -> 대우조선해양 · 2026 한화오션');
    expect(flow).toMatch(/갈래 -> 대우종합기계 · \d{4}\S* HD건설기계/);
    expect(flow).toContain('<=2005-06-13 [법인] 청산');
  });
  it('no verified change: says 미확인 instead of an empty flow', () => {
    const r = run('WHOIS 가상계열사 05');
    const flow = flowLines(r.result.text);
    expect(flow[0]).toContain('미확인 :: 1998~2026 사이 확인된 변화 기록이 없습니다.');
    expect(flow.at(-1)).toMatch(/^ {2}2026 +미확인/);
  });
  it('US company (Kodak): filings in date order, [사업] asset sale kept apart from the [법인] steps', () => {
    const flow = flowLines(run('WHOIS Kodak', { repo: publicRepo }).result.text);
    expect(flow.map((l) => l.slice(2, 15).trim()).filter(Boolean)).toEqual(['1998-12-31', '2012-01-19', '2013-09-03', '2025-12-31']);
    const text = flow.join('\n');
    expect(text).toMatch(/2013-09-03 +\[법인\] Chapter 11 졸업: 기존 주식 소각\(법인은 존속\) \*손바뀜/);
    expect(text).toMatch(/\[사업\] 개인 이미징·문서 이미징 사업을 KPP/);
  });
  it('English WHOIS has the same flow', () => {
    const flow = flowLines(run('WHOIS DSME', { lang: 'en' }).result.text).join('\n');
    expect(flow).toContain('[ENTITY] Acquired -> Hanwha Group *owner change');
    expect(flow).toMatch(/2026 +Hanwha Ocean \/ Hanwha Group · current \(2026-10-05\)/);
  });
  it('unverified event is tagged 미확인 in the flow', () => {
    expect(flowLines(run('WHOIS 가상계열사 04').result.text).join('\n')).toContain('· 미확인');
  });
  it('dates go forward, and *owner-change marks equal the summary count, for every company', () => {
    for (const repo of [fixtureRepo, publicRepo]) {
      for (const c of repo.companies()) {
        const q = c.global ? c.global.ticker ?? c.global.name : c.no !== null ? `#${c.no}` : c.name_ko;
        const r = run(`WHOIS ${q}`, { repo });
        const flow = flowLines(r.result.text);
        expect(flow.length, q).toBeGreaterThan(0);
        const dates = flow.map((l) => l.slice(2, 15).trim().replace(/^<=/, '')).filter((d) => /^\d{4}/.test(d));
        // 같은 해 안에서 연도만 적은 줄(2026)이 날짜까지 적은 줄(2026-01-01) 뒤에 오는 것은 정상이다.
        const years = dates.map((d) => Number(d.slice(0, 4)));
        expect([...years].sort((a, b) => a - b), q).toEqual(years);
        const marks = flow.join('\n').split('*손바뀜').length - 1;
        expect(marks, q).toBe(companySummary(c, repo).ownerChanges);
      }
    }
  });
});

describe('LINEAGE', () => {
  it('대우중공업: split tree with child branches to 2026', () => {
    const r = run('LINEAGE 대우중공업');
    expect(r.result.text).toContain('갈래 :: 대우조선해양');
    expect(r.result.text).toContain('2026 한화오션');
    expect(r.transcript).toMatchSnapshot();
  });

  it('㈜대우 via #1 includes private records with the 열람 label', () => {
    const r = run('LINEAGE #1');
    expect(r.result.text).toContain('리서치 기록 (1건, 로컬 전용)');
    expect(r.result.text).toMatch(/\] 열람(\s|$)/);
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
