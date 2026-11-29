import { describe, expect, it } from 'vitest';
import { displayWidth } from '@/lib/text/width';
import { storyPage, STORY_WIDTH } from '@/lib/terminal/story';
import { STAGES } from '@/lib/story/model';
import { PublicRepo } from '@/lib/archive/repo';
import { run } from './helpers';

// eslint-disable-next-line no-control-regex
const plain = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

describe('STORY screen', () => {
  it.each(STAGES.flatMap((s) => (['en', 'ko'] as const).map((lang) => [s.year, lang] as const)))('%s (%s) fits one 80x25 screen without paging', (year, lang) => {
    const page = storyPage(Number(year), lang, 80, PublicRepo);
    expect(page.lines.length).toBeLessThanOrEqual(23);
    for (const line of page.lines) expect(displayWidth(plain(line)), plain(line)).toBeLessThanOrEqual(STORY_WIDTH);
    expect(plain(page.lines[0]!)).toContain(`[>${year}<]`);
    expect(page.menu).toHaveLength(6);
  });

  it('1999 shows the recorded workout event and its source id', () => {
    const text = storyPage(1999, 'en', 80, PublicRepo).lines.map(plain).join('\n');
    expect(text).toContain('Creditors place 12');
    expect(text).toContain('under workout');
    expect(text).toMatch(/SOURCE sed-\d+/);
  });

  it('shows how the signal map counts add up (8 live, 3 last seen, 2 ended, 5 gap)', () => {
    const text = storyPage(2026, 'en', 80, PublicRepo).lines.map(plain).join('\n');
    expect(text).toMatch(/8 live\s+3 last seen/);
    expect(text).toMatch(/2 ended\s+5 gap/);
    // 네 가지 상태가 모두 화면에 보인다(빈칸 행이 "더 있음" 뒤로 밀리지 않는다)
    expect(text).toContain('===>');
    expect(text).toContain('--->');
    expect(text).toContain('--x');
    expect(text).toContain('[GAP]');
  });

  it('an unknown year is refused with the allowed list, and a narrow screen is refused', () => {
    expect(storyPage(1900, 'en', 80).lines.join(' ')).toContain('1999');
    expect(storyPage(1999, 'en', 60).lines.join(' ')).toContain('80');
  });

  it('runs as a command: clears the screen, switches to the ANSI palette, one page, number keys pick a year', () => {
    const r = run('STORY 1999', { repo: PublicRepo, lang: 'en' });
    expect(r.result.effects).toContainEqual({ type: 'clear' });
    expect(r.result.effects).toContainEqual({ type: 'color', theme: 'ansi' });
    expect(r.result.pages).toBe(1);
    expect(r.screen).toContain('[>1999<]');
    const n = run('STORY', { repo: PublicRepo, lang: 'en' });
    expect(n.screen).toContain('[>1999<]');
    const idx = run('STORY 6', { repo: PublicRepo, lang: 'en' });
    expect(idx.screen).toContain('[>2026<]');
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
