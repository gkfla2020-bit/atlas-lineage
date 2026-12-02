import { describe, expect, it } from 'vitest';
import { stripAnsi } from '@/lib/terminal/ansi';
import { displayWidth } from '@/lib/text/width';
import { TerminalSession } from '@/lib/terminal/session';
import { companySummary } from '@/lib/terminal/commands';
import { sideStats } from '@/lib/terminal/navigation';
import { INBOUND_TYPES, headcountSummary, profileDocs, revenueSummary } from '@/lib/archive/summary';
import { inspect } from '@/lib/graph/inspector';
import { fixtureRepo, run } from './helpers';

const lines = (t: string) => stripAnsi(t).split('\n');
const usCompanies = () => fixtureRepo.companiesIn('US');
const ref = (c: ReturnType<typeof usCompanies>[number]) => c.global!.ticker ?? c.global!.name;
/** WHOIS 한 줄 항목(예: '직원 수')과 그 아래 이어진 줄들 */
function fieldBlock(text: string, label: string): string {
  const ls = lines(text);
  const i = ls.findIndex((l) => l.startsWith(`  ${label}`));
  if (i < 0) return '';
  const out = [ls[i]!];
  for (let j = i + 1; j < ls.length && /^ {14}\S/.test(ls[j]!); j++) out.push(ls[j]!);
  return out.join(' ').replace(/\s+/g, ' ').trim();
}

describe('US companies in the terminal', () => {
  it('WHOIS Apple: 1998 name as filed, summary, CIK, evidence', () => {
    const r = run('WHOIS Apple');
    // v4: 이분법 대신 사건 단위 표기
    expect(r.result.text).toContain('Apple Computer, Inc. · 미국 사례 10곳(선정) · ');
    expect(r.result.text).not.toMatch(/흥한|망한|생존/);
    // 근거 사료 건수는 숫자를 박아 두지 않고, 2026 인스펙터의 사료 목록 수와 같은지 본다.
    const n = inspect(fixtureRepo, fixtureRepo.findCompany('Apple').match!.key)!.sources.length;
    expect(lines(r.result.text)[1]).toMatch(new RegExp(`손바뀜 0회 \\| 28년 \\(1998-2026\\) \\| 1998 법인: 존속 \\| 근거 사료 ${n}건`));
    expect(r.result.text).toContain('0000320193');
    expect(r.screen).toMatchSnapshot();
  });

  it('evidence count = the inspector source list, for all 10 US companies', () => {
    for (const c of fixtureRepo.companiesIn('US')) {
      const docs = new Set(companySummary(c, fixtureRepo).evidenceDocs);
      const ins = inspect(fixtureRepo, c.key)!;
      expect(new Set(ins.sources.map((s) => s.doc_id)), c.key).toEqual(docs);
      // 회사 정보(직원 수·매출) 근거도 들어 있다
      for (const d of profileDocs(c.global!)) expect(docs.has(d), `${c.key} ${d}`).toBe(true);
      const t = run(`WHOIS ${c.global!.ticker ?? c.global!.name}`).result.text;
      expect(lines(t)[1], c.key).toContain(`근거 사료 ${docs.size}건`);
    }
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
    expect(t).toContain('1998 법인: 청산');
  });

  it('LINEAGE Lehman separates [사업] asset sale from [법인] liquidation', () => {
    const r = run('LINEAGE Lehman');
    const t = r.result.text;
    expect(t).toMatch(/2008-09-16 \[사업\] 자산 매각/);
    expect(t).toMatch(/2008-09-15 \[법인\] Chapter 11 신청/);
    expect(t).toMatch(/2012-03-06 \[법인\] 계획 발효/);
    expect(t).toContain('1998 법인: 청산');
    expect(r.transcript).toMatchSnapshot();
  });

  it('LINEAGE Kodak: Chapter 11, emergence with owner change, entity survives', () => {
    const r = run('LINEAGE Kodak', { lang: 'en' });
    const t = r.result.text;
    expect(t).toMatch(/2012-01-19 \[ENTITY\] Chapter 11/);
    expect(t).toMatch(/2013-09-03 \[ENTITY\] emerged \*owner change/);
    expect(t).toMatch(/2013-09-03 \[BUSINESS\] asset sale/);
    expect(t).toContain('1998 entity: survives');
    expect(t).toContain('Chapter 11, 2012 · emerged 2013');
    expect(r.transcript).toMatchSnapshot();
  });

  it('GO US compares both sides from the records and numbers the 10 companies', () => {
    const r = run('GO US');
    const t = r.result.text;
    expect(t).toMatch(/한국 · 대우그룹 계보 기록 18곳/);
    expect(t).toMatch(/미국 · 선정 사례 10곳, SEC EDGAR/);
    expect(t).toMatch(/존속 6 · 합병 1 · 매각 0 · 청산 3 · 판단 못 함 0/);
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
    // v4: 보고 기준일과 제출일을 따로 적는다(design-copy-rules 3항)
    expect(t).toContain('8-K · 보고 기준일 2001-12-02 · 제출 2001-12-17 · CIK');
    expect(t).toContain('0001024401 · 0001024401-01-500046');
    expect(t).toMatch(/원문 해시\s+sha256 [0-9a-f]{12}…/);
    expect(t).toContain('근거: SEC에서 받아 발췌 대조');
  });

  it('TRACE 37 and GO WHOIS stay Daewoo-only', () => {
    expect(run('GO WHOIS').result.text).not.toContain('Apple');
    expect(run('TRACE 37').result.text).not.toContain('Enron');
  });
});

describe('US company facts in WHOIS (headcount, revenue, deals)', () => {
  it('every US company: 직원 수 and 매출 lines with bracketed doc IDs, or 미확인 with a gap', () => {
    for (const c of usCompanies()) {
      const t = run(`WHOIS ${ref(c)}`).result.text;
      for (const [label, pl] of [
        ['직원 수', headcountSummary(c.global!)],
        ['매출', revenueSummary(c.global!)],
      ] as const) {
        const block = fieldBlock(t, label);
        expect(block, `${c.key} ${label}`).not.toBe('');
        expect(pl, c.key).not.toBeNull();
        if (pl!.docs.length) for (const d of pl!.docs) expect(block, `${c.key} ${d}`).toContain(d);
        else expect(block, c.key).toContain('미확인');
        if (block.includes('미확인')) expect(pl!.gaps.length, `${c.key} ${label}: 미확인 needs a gap`).toBeGreaterThan(0);
      }
    }
  });

  it('Amazon: employees approx. 2,100 -> approx. 1,576,000; Whole Foods in the flow', () => {
    const t = run('WHOIS Amazon').result.text;
    expect(fieldBlock(t, '직원 수')).toContain('1998-12-31 약 2,100명 -> 2025-12-31 약 1,576,000명');
    expect(fieldBlock(t, '매출')).toContain('1998-12-31 609,996천 달러 (Net sales) -> 2025-12-31 716,924백만 달러 (Net Sales)');
    expect(t).toMatch(/2017-08-28 +\[사업\] Whole Foods Market 인수/);
  });

  it('Walmart revenue as filed: the full figure, then billions, terms kept', () => {
    const t = run('WHOIS Walmart', { lang: 'en' }).result.text;
    expect(fieldBlock(t, 'REVENUE')).toContain('1999-01-31 $137,634,000,000 (net sales) -> 2026-01-31 $713.2 billion (total revenues)');
  });

  it('Blockbuster: 1998 미확인 with the reason; WorldCom: two groups joined by +', () => {
    const b = run('WHOIS Blockbuster').result.text;
    expect(fieldBlock(b, '직원 수')).toMatch(/^직원 수 1998 미확인 -> 2010-01-03 약 48,000명 · Chapter 11 전 마지막 연차보고서/);
    expect(b).toContain('Blockbuster 몫이 따로 없음');
    const w = fieldBlock(run('WHOIS WorldCom').result.text, '직원 수');
    expect(w).toContain('약 61,800명 (WorldCom 그룹 · 정규·시간제) + 약 23,200명 (MCI 그룹 · 정규·시간제) · Chapter 11 전 마지막 연차보고서');
  });

  it('Berkshire revenue: 미확인 on both sides, with the table-header reason', () => {
    const t = run('WHOIS Berkshire').result.text;
    expect(fieldBlock(t, '매출')).toBe('매출 미확인');
    expect(t).toContain('단위 머리말이 숫자와 멀어');
  });

  it('English WHOIS uses EMPLOYEES / REVENUE with the same documents', () => {
    for (const c of usCompanies()) {
      const en = run(`WHOIS ${ref(c)}`, { lang: 'en' }).result.text;
      expect(fieldBlock(en, 'EMPLOYEES'), c.key).not.toBe('');
      expect(fieldBlock(en, 'REVENUE'), c.key).not.toBe('');
      for (const d of profileDocs(c.global!)) expect(en, `${c.key} ${d}`).toContain(d);
    }
  });

  it('the SUMMARY / 요약 tag appears once per WHOIS (wrapped English lines did not repeat it)', () => {
    for (const c of usCompanies()) {
      for (const lang of ['ko', 'en'] as const) {
        const t = run(`WHOIS ${ref(c)}`, { lang }).result.text;
        const tag = lang === 'ko' ? ' 요약 ' : ' SUMMARY ';
        expect(t.split(tag).length - 1, `${c.key} ${lang}`).toBe(1);
      }
    }
  });

  it('every WHOIS and LINEAGE line fits 80 columns, in both languages', () => {
    for (const c of usCompanies()) {
      for (const lang of ['ko', 'en'] as const) {
        for (const cmd of ['WHOIS', 'LINEAGE']) {
          for (const l of lines(run(`${cmd} ${ref(c)}`, { lang }).result.text)) expect(displayWidth(l), `${cmd} ${c.key} ${lang}: ${l}`).toBeLessThanOrEqual(80);
        }
      }
    }
  });

  it('acquisitions show as [사업] in the flow and in LINEAGE with their filing IDs', () => {
    for (const c of usCompanies()) {
      const acq = c.global!.events.filter((e) => e.type === 'acquisition');
      if (!acq.length) continue;
      const w = run(`WHOIS ${ref(c)}`).result.text;
      const lin = run(`LINEAGE ${ref(c)}`).result.text;
      for (const e of acq) {
        expect(w, e.id).toMatch(new RegExp(`${e.date} +\\[사업\\] `));
        expect(lin, e.id).toMatch(new RegExp(`${e.date} +\\[사업\\] 인수`));
        for (const s of e.sources) expect(lin.replace(/\s+/g, ''), `${e.id} ${s.doc_id}`).toContain(s.doc_id);
      }
    }
  });

  it('GO US splits business events into out (sale, split) and acquired (in); Korea acquisitions are not collected', () => {
    const us = usCompanies();
    const inbound = us.flatMap((c) => c.global!.events).filter((e) => e.layer === 'business' && INBOUND_TYPES.has(e.type)).length;
    const business = us.flatMap((c) => c.global!.events).filter((e) => e.layer === 'business').length;
    const s = sideStats(fixtureRepo, 'US');
    expect(s.acquisitionsIn).toBe(inbound);
    expect(s.businessOut).toBe(business - inbound);
    const kr = sideStats(fixtureRepo, 'KR', (c) => c.affiliate !== null);
    expect(kr.acquisitionsIn).toBeNull();
    const t = run('GO US').result.text;
    expect(t).toContain(`사업 나감 ${business - inbound} / 인수 ${inbound}`);
    expect(t).toContain(`사업 나감 ${kr.businessOut} / 인수 0 (수집 안 함)`);
    expect(run('GO US', { lang: 'en' }).result.text).toContain('acquired 0 (not collected)');
  });
});
