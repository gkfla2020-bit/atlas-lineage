import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { lineage, whois } from '@/lib/terminal/commands';
import { runCommand } from '@/lib/terminal/engine';

const ctx = { lang: 'en' as const, cols: 80, repo: PublicRepo, now: () => 0 };
const companyContext = (line: string) => runCommand(line, ctx).effects.find((e) => e.type === 'company-context');

describe('terminal company context', () => {
  it('WHOIS and LINEAGE emit the stable Korean company key without changing text', () => {
    const w = runCommand('WHOIS Daewoo Motor', ctx);
    const l = runCommand('LINEAGE Daewoo Motor', ctx);
    expect(w.effects).toContainEqual({ type: 'company-context', companyKey: 'daewoo-motor' });
    expect(l.effects).toContainEqual({ type: 'company-context', companyKey: 'daewoo-motor' });
    expect(w.lines.slice(0, -1)).toEqual(whois('Daewoo Motor', PublicRepo, 'en', 80));
    expect(l.lines.slice(0, -1)).toEqual(lineage('Daewoo Motor', PublicRepo, 'en', 80));
  });

  it('supports a U.S. comparison company', () => {
    expect(companyContext('WHOIS AAPL')).toEqual({ type: 'company-context', companyKey: 'us-apple' });
  });

  it('does not emit context for unknown or ambiguous lookups', () => {
    expect(companyContext('WHOIS no-such-company')).toBeUndefined();
    expect(companyContext('WHOIS 대우전')).toBeUndefined();
  });

  it('maps a source only when its cited events resolve to one company', () => {
    expect(companyContext('SOURCE sed-10097618')).toEqual({ type: 'company-context', companyKey: 'daewoo-motor' });
    expect(companyContext('SOURCE sed-12500036')).toBeUndefined();
  });
});
