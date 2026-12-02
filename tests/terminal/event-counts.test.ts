import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { companySummary, help, whois } from '@/lib/terminal/commands';
import { usCompare } from '@/lib/terminal/navigation';
import { stripAnsi } from '@/lib/terminal/ansi';

const text = (lines: string[]) => stripAnsi(lines.join('\n'));

describe('one event count on every screen (live cross-check 2, item 1 and 3)', () => {
  it('WHOIS Daewoo International: the summary says 5 events, and the year list shows all 5 (the 2010-08-30 signing too)', () => {
    const t = text(whois('Daewoo International', PublicRepo, 'en', 100));
    expect(t.replace(/\s+/g, ' ')).toMatch(/5 events \(changes: 3 entity \+ 1 business; 1 of the 5 is not a change\)/);
    expect(t).toMatch(/2010-08-30 +\[CONTEXT\] POSCO signs to buy Daewoo International/);
    const dated = t.split('\n').filter((l) => /^ {2}(\d{4}-\d{2}(-\d{2})?)\s/.test(l));
    expect(dated).toHaveLength(5);
  });

  it('for every Korean affiliate, the [CONTEXT] lines are the events that are not a change (1998 and later)', () => {
    for (const c of PublicRepo.companiesIn('KR')) {
      if (!c.affiliate) continue;
      const a = c.affiliate;
      const sum = companySummary(c, PublicRepo);
      const changeIds = new Set(a.transitions.map((x) => x.eventId));
      const ctx = PublicRepo.allEvents().filter((e) => e.origin === 'public' && e.company_ids.includes(a.id) && !changeIds.has(e.id));
      expect(sum.record.context, a.id).toBe(ctx.length);
      const shown = text(whois(c.name_en ?? c.name_ko, PublicRepo, 'en', 100)).split('\n').filter((l) => /^ {2}\S+ +\[CONTEXT\]/.test(l)).length;
      expect(shown, a.id).toBe(ctx.filter((e) => e.date >= '1998').length);
    }
  });

  it('Compare: the Korea sum is spelled out and ties to the event total the home screen prints', () => {
    const t = text(usCompare(PublicRepo, 'en', 100).lines);
    const pub = PublicRepo.group.events;
    expect(pub).toHaveLength(87);
    const links = PublicRepo.companiesIn('KR').flatMap((c) => c.affiliate?.transitions ?? []).length;
    const distinct = new Set(PublicRepo.companiesIn('KR').flatMap((c) => (c.affiliate?.transitions ?? []).map((x) => x.eventId))).size;
    expect(t).toContain('acquired 0 (not collected)');
    expect(t.replace(/\s+/g, ' ')).toContain(`Korea sums to ${links} company changes`);
    expect(t.replace(/\s+/g, ' ')).toContain(`Korea archive's ${pub.length} events (the home screen's count) = ${distinct} change events`);
    expect(distinct + (pub.length - distinct)).toBe(pub.length);
  });
});

describe('"reviewed 0" and "UNVERIFIED" are not read as "not verified" (item 4)', () => {
  it('HELP says what the labels mean: opened, editor review not started, UNVERIFIED = gap not error', () => {
    const t = text(help('en', 100)).replace(/\s+/g, ' ');
    expect(t).toContain('editor review: not started');
    expect(t).toContain('not a finding that the event is wrong');
  });
  it('the year-by-year legend explains the untagged and UNVERIFIED lines', () => {
    const t = text(whois('Daewoo International', PublicRepo, 'en', 100)).replace(/\s+/g, ' ');
    expect(t).toContain('an editor has not read it yet');
    expect(t).toContain('UNVERIFIED: no source page opened yet');
  });
});
