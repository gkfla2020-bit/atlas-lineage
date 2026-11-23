import { describe, expect, it } from 'vitest';
import { stripAnsi } from '@/lib/terminal/ansi';
import { displayWidth } from '@/lib/text/width';
import { TerminalSession } from '@/lib/terminal/session';
import { fixtureRepo, run } from './helpers';

const lines = (t: string) => stripAnsi(t).split('\n');

describe('US companies in the terminal', () => {
  it('WHOIS Apple: 1998 name as filed, summary, CIK, evidence', () => {
    const r = run('WHOIS Apple');
    expect(r.result.text).toContain('Apple Computer, Inc. · 미국 · 흥한 기업');
    expect(lines(r.result.text)[1]).toMatch(/손바뀜 0회 \| 28년 \(1998-2026\) \| 결과 생존 \| 근거 사료 3건/);
    expect(r.result.text).toContain('0000320193');
    expect(r.screen).toMatchSnapshot();
  });

  it('WHOIS AAPL (ticker) and WHOIS 320193 (CIK) reach the same company', () => {
    const a = run('WHOIS AAPL').result.text;
    expect(run('WHOIS 320193').result.text).toBe(a);
    expect(run('WHOIS apple').result.text).toBe(a);
  });

  it('WHOIS Blockbuster: 1998 = owned by Viacom, two owner changes', () => {
    const t = run('WHOIS Blockbuster').result.text;
    expect(t).toContain('Blockbuster Inc. (Viacom Inc. 소유)');
    expect(t).toMatch(/손바뀜 2회/);
    expect(t).toContain('결과 청산');
  });

  it('LINEAGE Lehman separates [사업] asset sale from [법인] liquidation', () => {
    const r = run('LINEAGE Lehman');
    const t = r.result.text;
    expect(t).toMatch(/2008-09-16 \[사업\] 자산 매각/);
    expect(t).toMatch(/2008-09-15 \[법인\] Chapter 11 신청/);
    expect(t).toMatch(/2012-03-06 \[법인\] 계획 발효/);
    expect(t).toContain('결과 청산');
    expect(r.transcript).toMatchSnapshot();
  });

  it('LINEAGE Kodak: Chapter 11, emergence with owner change, entity survives', () => {
    const r = run('LINEAGE Kodak', { lang: 'en' });
    const t = r.result.text;
    expect(t).toMatch(/2012-01-19 \[ENTITY\] Chapter 11/);
    expect(t).toMatch(/2013-09-03 \[ENTITY\] emerged \*owner change/);
    expect(t).toMatch(/2013-09-03 \[BUSINESS\] asset sale/);
    expect(t).toContain('fate survived');
    expect(r.transcript).toMatchSnapshot();
  });

  it('GO US compares both sides from the records and numbers the 10 companies', () => {
    const r = run('GO US');
    const t = r.result.text;
    expect(t).toMatch(/한국 · 대우그룹 계보 기록 18곳/);
    expect(t).toMatch(/미국 · SEC EDGAR 비교군 10곳/);
    expect(t).toMatch(/생존 6 · 합병 1 · 매각 0 · 청산 3 · 미확인 0/);
    for (const l of lines(t)) expect(displayWidth(l)).toBeLessThanOrEqual(79);
    expect(r.screen).toMatchSnapshot();
  });

  it('GO US then a number opens that company; then 1 opens its lineage', () => {
    const s = new TerminalSession({ repo: fixtureRepo, lang: 'ko', fast: true, now: () => 0 });
    s.run('GO US');
    const enron = s.run('6');
    expect(enron.ran).toBe('WHOIS Enron Corp.');
    expect(enron.text).toContain('WHOIS :: Enron Corp.');
    const lin = s.run('1');
    expect(lin.ran).toBe('LINEAGE Enron Corp.');
    expect(lin.text).toMatch(/2001-12-02 \[법인\] Chapter 11 신청/);
  });

  it('SOURCE on a SEC filing shows form, CIK, accession and the original hash', () => {
    const t = run('SOURCE sec-1024401-000102440101500046').result.text;
    expect(t).toContain('Form 8-K · CIK 0001024401 · 0001024401-01-500046');
    expect(t).toMatch(/원문 해시\s+sha256 [0-9a-f]{12}…/);
    expect(t).toContain('근거: SEC에서 받아 발췌 대조');
  });

  it('TRACE 37 and GO WHOIS stay Daewoo-only', () => {
    expect(run('GO WHOIS').result.text).not.toContain('Apple');
    expect(run('TRACE 37').result.text).not.toContain('Enron');
  });
});
