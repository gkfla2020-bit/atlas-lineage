import { describe, expect, it } from 'vitest';
import { displayWidth } from '@/lib/text/width';
import { storyPage, STORY_WIDTH, STORY_YEARS } from '@/lib/terminal/story';
import { PublicRepo } from '@/lib/archive/repo';
import { run } from './helpers';

// eslint-disable-next-line no-control-regex
const plain = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

describe('STORY screen (act 1: the breakup, 1998-2000)', () => {
  it.each(STORY_YEARS.flatMap((y) => (['en', 'ko'] as const).map((lang) => [y, lang] as const)))('%s (%s) fits one 80x25 screen without paging', (year, lang) => {
    const page = storyPage(year, lang, 80, PublicRepo);
    expect(page.lines.length).toBeLessThanOrEqual(23);
    for (const line of page.lines) expect(displayWidth(plain(line)), plain(line)).toBeLessThanOrEqual(STORY_WIDTH);
    expect(plain(page.lines[0]!)).toContain(`[>${year}<]`);
    expect(page.menu).toHaveLength(3);
  });

  it('1999 lists exactly the 12 affiliates of the recorded workout, each marked [W]', () => {
    const text = storyPage(1999, 'en', 80, PublicRepo).lines.map(plain).join('\n');
    expect(text).toContain('12 AFFILIATES IN THIS EVENT');
    expect(text).toContain('Creditors place 12');
    expect(text).toContain('under workout');
    expect(text.match(/\[W\]/g)).toHaveLength(9); // 12 rows, the first 9 shown, the rest as "+3 more"
    expect(text).toContain('+3 more');
    expect(text).toMatch(/SOURCE sed-\d+/);
  });

  it('does not repeat the signal map: no today-status counters or connector lines on the act-1 screen', () => {
    for (const y of STORY_YEARS) {
      const text = storyPage(y, 'en', 80, PublicRepo).lines.map(plain).join('\n');
      expect(text).not.toMatch(/\d live\s+\d last seen/);
      expect(text).not.toContain('===>');
      expect(text).toContain('SIGNAL'); // points to the next act instead
    }
  });

  it('1998 shows the events of the year and the 41-affiliate summary', () => {
    const text = storyPage(1998, 'en', 80, PublicRepo).lines.map(plain).join('\n');
    expect(text).toContain('EVENTS OF THE YEAR');
    expect(text).toContain('41 affiliates');
  });

  it('a year after the breakup is refused and points to SIGNAL; a narrow screen is refused', () => {
    const r = storyPage(2023, 'en', 80).lines.join(' ');
    expect(r).toContain('1998, 1999, 2000');
    expect(r).toContain('SIGNAL');
    expect(storyPage(1999, 'en', 60).lines.join(' ')).toContain('80');
  });

  it('runs as a command: clears the screen, switches to the ANSI palette, one page, number keys pick a year', () => {
    const r = run('STORY 1999', { repo: PublicRepo, lang: 'en' });
    expect(r.result.effects).toContainEqual({ type: 'clear' });
    expect(r.result.effects).toContainEqual({ type: 'color', theme: 'ansi' });
    expect(r.result.pages).toBe(1);
    expect(r.screen).toContain('[>1999<]');
    expect(run('STORY', { repo: PublicRepo, lang: 'en' }).screen).toContain('[>1999<]');
    expect(run('STORY 3', { repo: PublicRepo, lang: 'en' }).screen).toContain('[>2000<]');
  });
});

describe('SIGNAL command and the flow between screens', () => {
  it('SIGNAL asks the web page to open the signal view and tells SSH users to use STORY', () => {
    const r = run('SIGNAL', { repo: PublicRepo, lang: 'en' });
    expect(r.result.effects).toContainEqual({ type: 'signal' });
    expect(r.result.text).toContain('STORY');
  });

  it('the story screen points to SIGNAL, and every signal branch can open its own LINEAGE page', async () => {
    const text = storyPage(1999, 'en', 80, PublicRepo).lines.map(plain).join('\n');
    expect(text).toContain('SIGNAL');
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
    expect(r.result.text).toContain('2.original article');
    const next = r.session.run('2');
    expect(next.effects.some((e) => e.type === 'microfilm')).toBe(true);
  });
});
