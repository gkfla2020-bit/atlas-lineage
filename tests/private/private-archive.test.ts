/**
 * 실제 비공개 데이터로 메인 명령을 확인한다(로컬 전용).
 * 이 파일에는 리서치 ID나 내용을 쓰지 않는다. 확인할 대상은 데이터에서 동적으로 고른다.
 * 스냅샷은 vitest.private.config.ts가 저장소 밖에 쓴다.
 */
import { describe, expect, it } from 'vitest';
import { createRepo } from '@/lib/archive/repo';
import { daewoo } from '@/lib/archive/load';
import { loadPrivateArchive } from '@/lib/archive/private-load.server';
import { TerminalSession } from '@/lib/terminal/session';
import { measure } from '../terminal/perf-measure';

const archive = loadPrivateArchive();

describe.skipIf(!archive)('private archive (local only)', () => {
  const a = archive!;
  const repo = createRepo(daewoo, a);
  const run = (cmd: string) => {
    const s = new TerminalSession({ repo, lang: 'ko', now: () => 0 });
    s.prompt();
    const r = s.run(cmd);
    return { text: r.text, transcript: s.grid.transcript(), screen: s.grid.toText() };
  };

  it('aggregates match the import report (A5 excluded)', () => {
    const verified = a.events.filter((e) => e.verified).length;
    expect(a.events.length).toBe(a.report.events_total);
    expect(verified).toBe(a.report.events_verified);
    expect(a.events.length - verified).toBe(a.report.events_unverified);
    expect(a.report.reviewed).toBe(0);
    expect(a.report.excluded_modules).toContain('A5');
    console.log(
      `PRIVATE events ${a.events.length} opened ${verified} unverified ${a.events.length - verified} ` +
        `(target ${a.report.target.total}/${a.report.target.verified}/${a.report.target.unverified}) roster ${a.roster.rows.length}`,
    );
  });

  it('TRACE 37 and TRACE 41 list the 37 real rows', () => {
    const t37 = run('TRACE 37');
    const t41 = run('TRACE 41');
    const rows = (t: string) => t.split('\n').filter((l) => /^ {2}\d{2} {3}/.test(l));
    expect(rows(t37.text)).toHaveLength(37);
    expect(rows(t41.text)).toEqual(rows(t37.text));
    expect(t41.text).toContain("'41개사'");
    expect(t37.transcript).toMatchSnapshot();
    expect(t41.transcript).toMatchSnapshot();
  });

  it('TRACE 9999 lists the basis and 41-claim sources', () => {
    const r = run('TRACE 9999');
    expect(r.text).toContain('미수록');
    for (const id of a.roster.basis.doc_ids) expect(r.text).toContain(id);
    expect(r.transcript).toMatchSnapshot();
  });

  it('WHOIS on two real roster companies', () => {
    const linked = a.roster.rows.find((x) => x.affiliate_id)!;
    const onlyRoster = a.roster.rows.find((x) => !x.affiliate_id && x.status_2026 && x.status_2026 !== 'unknown') ?? a.roster.rows.find((x) => !x.affiliate_id)!;
    for (const row of [linked, onlyRoster]) {
      const r = run(`WHOIS ${row.name_ko}`);
      expect(r.text).not.toContain('미수록');
      expect(r.text).toContain('1998 명단');
      expect(r.transcript).toMatchSnapshot();
    }
  });

  it('LINEAGE on the company with the most research records and on 대우중공업', () => {
    const count = new Map<string, number>();
    for (const e of a.events) for (const c of e.company_ids) count.set(c, (count.get(c) ?? 0) + 1);
    const top = [...count.entries()].sort((x, y) => y[1] - x[1])[0]![0];
    const company = repo.findCompany(top).match!;
    const r1 = run(`LINEAGE ${company.name_ko}`);
    expect(r1.text).toContain('리서치 기록');
    const r2 = run('LINEAGE 대우중공업');
    expect(r1.transcript).toMatchSnapshot();
    expect(r2.transcript).toMatchSnapshot();
  });

  it('SOURCE with and without an excerpt; unverified events show 미확인', () => {
    const withQ = a.sources.find((s) => s.quote)!;
    const noQ = a.sources.find((s) => !s.quote)!;
    const r1 = run(`SOURCE ${withQ.doc_id}`);
    expect(r1.text).toContain(withQ.quote_hash!);
    const r2 = run(`SOURCE ${noQ.doc_id}`);
    expect(r2.text).toContain('발췌 없음');
    expect(r1.screen).toMatchSnapshot();
    expect(r2.screen).toMatchSnapshot();
    const unv = a.events.find((e) => !e.verified)!;
    const c = unv.company_ids.length ? repo.findCompany(unv.company_ids[0]!).match : null;
    if (c) expect(run(`LINEAGE ${c.name_ko}`).text).toContain('미확인');
  });

  it('response time with the merged repo: < 300 ms max', () => {
    const rows = measure(repo);
    console.log(`PERF private ${JSON.stringify(rows)}`);
    for (const r of rows) expect(r.max, r.cmd).toBeLessThan(300);
  });
});
