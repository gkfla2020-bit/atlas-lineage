import { describe, expect, it } from 'vitest';
import { stripAnsi } from '@/lib/terminal/ansi';
import { run } from './helpers';

// 2026-12-04: a Kiroween reviewer typed ABOUT and got "unknown command"; and "survives 0" on the
// Korea-vs-U.S. screen read as a contradiction with the 2026 screens' "Still here 12".
const flat = (s: string) => stripAnsi(s).replace(/\s+/g, ' ');

describe('ABOUT', () => {
  it('answers the project, the live site and the demo video instead of "unknown command"', () => {
    for (const lang of ['en', 'ko'] as const) {
      const text = flat(run('ABOUT', { lang }).result.text);
      expect(text).not.toContain('unknown command');
      expect(text).toContain('https://al.sedaily.ai');
      expect(text).toContain('https://youtu.be/0P7mAbgvydE');
    }
  });

  it('counts come from the archive, ready-made words do not', () => {
    const text = flat(run('ABOUT', { lang: 'en' }).result.text);
    expect(text).toContain('18 company records');
    expect(text).toContain('87 events');
    expect(text).toContain('83 sources');
  });
});

describe('GO US · survives vs Still here', () => {
  it('says a fate is about the 1998 legal entity, above the numbers', () => {
    const text = flat(run('GO US', { lang: 'en' }).result.text);
    const label = text.indexOf('1998 legal entity');
    const korea = text.indexOf('KOREA · Daewoo Group');
    expect(label).toBeGreaterThanOrEqual(0);
    expect(korea).toBeGreaterThan(label);
  });

  it('ties the 2026 still-here count to the same screen instead of leaving the two numbers apart', () => {
    expect(flat(run('GO US', { lang: 'en' }).result.text)).toMatch(/2026: \d+ of the \d+ names or businesses carry on/);
    expect(flat(run('GO US', { lang: 'ko' }).result.text)).toMatch(/2026년: 18곳 중 \d+곳의 옛 이름이나 사업이 이어집니다/);
  });
});
