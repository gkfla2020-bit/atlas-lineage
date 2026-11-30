import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { runCommand } from '@/lib/terminal/engine';
import { stripAnsi } from '@/lib/terminal/ansi';

const text = (line: string, lang: 'en' | 'ko' = 'en') => stripAnsi(runCommand(line, { lang, cols: 80, repo: PublicRepo, now: () => 0 }).lines.join('\n'));

describe('terminal ASK (spec 03 task 6.3)', () => {
  it('an answerable question ends each sentence with a footnote mark and lists the article, date and URL', () => {
    const t = text('ASK Where is Daewoo International now?');
    expect(t).toMatch(/\[1\]/);
    expect(t).toMatch(/\[1\] \d{4}-\d{2}-\d{2} · /); // date and title follow the mark (long lines wrap, so the rest is checked apart)
    expect(t).toMatch(/READ \d+/);
    expect(t).toMatch(/https?:\/\//);
  });
  it('a question the records do not cover gets the not-recorded notice and no footnote', () => {
    const t = text("ASK What is Hanwha Ocean's market value?");
    expect(t).toContain('This information is not recorded in the archive.');
    expect(t).not.toMatch(/\[1\]/);
  });
  it('Korean answers use the same footnote form', () => {
    const t = text('ASK 대우조선해양은 지금 어디에 있나요?', 'ko');
    expect(t).toMatch(/\[1\]/);
    expect(t).toMatch(/https?:\/\//);
  });
});
