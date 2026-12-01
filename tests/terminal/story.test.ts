import { describe, expect, it } from 'vitest';
import { displayWidth } from '@/lib/text/width';
import { storyPage, STORY_WIDTH, STORY_YEARS } from '@/lib/terminal/story';
import { PublicRepo } from '@/lib/archive/repo';
import { parse } from '@/lib/terminal/parser';
import { TerminalSession } from '@/lib/terminal/session';
import { run } from './helpers';

// eslint-disable-next-line no-control-regex
const plain = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

describe('STORY screen (act 1: the breakup, 1998-2000)', () => {
  it.each(STORY_YEARS.flatMap((y) => (['en', 'ko'] as const).map((lang) => [y, lang] as const)))('%s (%s) fits one 80x25 screen without paging', (year, lang) => {
    const page = storyPage(year, lang, 80, PublicRepo);
    expect(page.lines.length).toBeLessThanOrEqual(21); // one page even with the status line and the F-key bar (PAGE_LINES_FRAMED)
    for (const line of page.lines) expect(displayWidth(plain(line)), plain(line)).toBeLessThanOrEqual(STORY_WIDTH);
    expect(plain(page.lines[0]!)).toContain(`[>${year}<]`);
    expect(page.menu).toHaveLength(3);
  });

  it('1999 lists exactly the 12 affiliates of the recorded workout, each marked [W]', () => {
    const text = storyPage(1999, 'en', 80, PublicRepo).lines.map(plain).join('\n');
    expect(text).toContain('12 NAMED IN THIS EVENT');
    expect(text).toContain('Creditors place 12');
    expect(text).toContain('under workout');
    expect(text.match(/\[W\]/g)).toHaveLength(8); // 12 rows, the first 8 shown, the rest as "+4 more"
    expect(text).toContain('+4 more');
    expect(text).toMatch(/SOURCE sed-\d+/);
  });

  it('does not show today: no today-status counters or connector lines on the 1998-2000 screen', () => {
    for (const y of STORY_YEARS) {
      const text = storyPage(y, 'en', 80, PublicRepo).lines.map(plain).join('\n');
      expect(text).not.toMatch(/\d live\s+\d last seen/);
      expect(text).not.toContain('===>');
      expect(text).toContain('TO 2026'); // points to 2026 instead
      expect(text).not.toContain('SIGNAL');
    }
  });

  it('the line drops on the 1999 workout screen only: NO CARRIER and the way to redial', () => {
    for (const lang of ['en', 'ko'] as const) {
      const at = (y: 1998 | 1999 | 2000) => storyPage(y, lang, 80, PublicRepo).lines.map(plain).join('\n');
      expect(at(1999)).toContain('NO CARRIER');
      expect(at(1999)).toContain('ATDT 2026');
      expect(at(1998)).not.toContain('NO CARRIER');
      expect(at(2000)).not.toContain('NO CARRIER');
      expect(at(1999)).toContain('TO 2026'); // the NEXT box still names the command
    }
  });

  it('ATDT 2026 is the same road as TO 2026 (and F5); other numbers stay the connect sound', () => {
    expect(parse('ATDT 2026')).toEqual(parse('TO 2026'));
    expect(parse('atdt 2026')).toEqual(parse('TO 2026'));
    expect(parse('ATDT 1998').kind).toBe('DIAL');
    expect(parse('ATDT').kind).toBe('DIAL');
    const r = run('ATDT 2026', { repo: PublicRepo, lang: 'en' });
    expect(r.result.effects.some((e) => e.type === 'mode')).toBe(true);
  });

  it('1998 shows the events of the year and the 41-affiliate summary', () => {
    const text = storyPage(1998, 'en', 80, PublicRepo).lines.map(plain).join('\n');
    expect(text).toContain('EVENTS OF THE YEAR');
    expect(text).toContain('41 affiliates');
  });

  it('a year after the breakup is refused and points to TO 2026; a narrow screen is refused', () => {
    const r = storyPage(2023, 'en', 80).lines.join(' ');
    expect(r).toContain('1998, 1999, 2000');
    expect(r).toContain('TO 2026');
    expect(storyPage(1999, 'en', 60).lines.join(' ')).toContain('80');
  });

  it('runs as a command: clears the screen, switches to the ANSI palette, one page, number keys pick a year', () => {
    const r = run('STORY 1999', { repo: PublicRepo, lang: 'en' });
    expect(r.result.effects).toContainEqual({ type: 'clear' });
    expect(r.result.effects).toContainEqual({ type: 'color', theme: 'pc' });
    expect(r.result.pages).toBe(1);
    expect(r.screen).toContain('[>1999<]');
    expect(run('STORY', { repo: PublicRepo, lang: 'en' }).screen).toContain('[>1999<]');
    // the web continues the 2026 story after the line drop only when the visitor saw it
    const drop = (cmd: string) => run(cmd, { repo: PublicRepo, lang: 'en' }).result.effects.some((e) => e.type === 'line-drop');
    expect(drop('STORY 1999')).toBe(true);
    expect(drop('STORY')).toBe(true);
    expect(drop('STORY 1998')).toBe(false);
    expect(drop('STORY 2000')).toBe(false);
    expect(run('STORY 3', { repo: PublicRepo, lang: 'en' }).screen).toContain('[>2000<]');
  });
});

describe('STORY on the framed screen (status line + F-key bar)', () => {
  it.each(STORY_YEARS.flatMap((y) => (['en', 'ko'] as const).map((lang) => [y, lang] as const)))('%s (%s) is one page, not 1/2', (year, lang) => {
    const s = new TerminalSession({ repo: PublicRepo, lang, fast: true, frame: true, now: () => 0 });
    s.prompt();
    const r = s.run(`STORY ${year}`);
    expect(r.pages).toBe(1);
    expect(s.grid.toText()).not.toMatch(/\[N\]/);
  });
});

describe('the flow between screens', () => {
  it('SIGNAL is no longer a command: it opens nothing', () => {
    const r = run('SIGNAL', { repo: PublicRepo, lang: 'en' });
    expect(r.result.effects.some((e) => (e as { type: string }).type === 'signal')).toBe(false);
  });

  it('every affiliate branch can open its own LINEAGE page', async () => {
    const { buildBranches } = await import('@/lib/story/model');
    for (const b of buildBranches('en', PublicRepo)) {
      expect(PublicRepo.findCompany(b.ref).match, b.key).not.toBeNull();
      const r = run(`LINEAGE ${b.ref}`, { repo: PublicRepo, lang: 'en' });
      expect(r.result.text, b.key).toContain('LINEAGE ::');
    }
  });
});

describe('LINEAGE → original article', () => {
  it('offers the latest event\'s source as menu option 2 and opens the microfilm reader with one number', () => {
    const r = run('LINEAGE #6', { repo: PublicRepo, lang: 'en' });
    expect(r.result.text).toContain('2. Original article');
    const next = r.session.run('2');
    expect(next.effects.some((e) => e.type === 'microfilm')).toBe(true);
  });
});
