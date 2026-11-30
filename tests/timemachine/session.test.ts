import { describe, expect, it } from 'vitest';
import { TerminalSession } from '@/lib/terminal/session';
import { parse } from '@/lib/terminal/parser';
import { fixtureRepo, publicRepo } from '../terminal/helpers';

/** 날짜에 기대지 않는 고정 시계: 2026-11-23 18:04:31 KST (= 09:04:31 UTC). */
const FIXED_NOW = Date.UTC(2026, 10, 23, 9, 4, 31);
const TODAY = '2026-11-23';
/** 같은 월·일이 다른 해에 그대로 쓰이는지 확인할 때 쓰는 기대값(오늘 날짜에서 만든다). */
const sameDayIn = (year: number) => `${year}-${TODAY.slice(5)}`;

const boot = (cmd?: string) => {
  const s = new TerminalSession({ repo: fixtureRepo, lang: 'ko', now: () => FIXED_NOW });
  s.boot(TODAY);
  if (cmd) s.run(cmd);
  return s;
};

describe('타임머신과 기존 터미널의 공존', () => {
  it('명령 해석기는 TUI/TIMEMACHINE/TM을 받는다', () => {
    for (const line of ['TUI', 'TUI 1999', 'tui key p', 'TIMEMACHINE', 'TM 2026']) {
      expect(parse(line).kind, line).toBe('TUI');
    }
  });

  it('명령·빠른 버튼으로 타임머신을 연다', () => {
    const s = boot();
    const r = s.run('TUI 1998');
    const text = s.grid.toText();
    expect(r.text.split('\n')).toHaveLength(24);
    expect(text).toContain('[1998]---[1999]---[2000]---[2005]---[2023]---[2026]');
    expect(text).toContain('서울경제 / Seoul Economic Daily');
    expect(s.tm?.year).toBe(1998);
    // 프롬프트는 25번째 줄에 하나만 남는다
    expect(text.split('ATLAS>').length).toBe(2);
  });

  it('TUI 1999는 그 시점에서 열린다', () => {
    const s = boot('TUI 1999');
    expect(s.tm?.year).toBe(1999);
    expect(s.grid.toText()).toContain('워크아웃 12');
  });

  it('키는 TUI KEY 한 줄로 처리되고 화면이 다시 그려진다', () => {
    const s = boot('TUI');
    const r = s.tmKey('RIGHT');
    expect(s.tm?.year).toBe(1999);
    expect(r.text.split('\n')).toHaveLength(24);
    expect(s.grid.toText()).toContain(sameDayIn(1999));
    // 기록(history)에는 키 입력이 쌓이지 않는다
    expect(s.history.filter((h) => /^TUI KEY/i.test(h))).toEqual([]);
  });

  it('타임머신에서 명령을 치면 읽기 모달로 보인다(화면을 잃지 않는다)', () => {
    const s = boot('TUI');
    const r = s.run('TRACE 37');
    expect(s.tm).not.toBeNull();
    expect(s.tm?.modal?.kind).toBe('reader');
    expect(r.text).toContain('TRACE 37');
    s.tmKey('ESC');
    expect(s.tm?.modal).toBeNull();
    expect(s.grid.toText()).toContain('분열 흐름');
  });

  it('Esc로 나가면 1998 PC통신 메뉴로 돌아가고 tm이 꺼진다', () => {
    const s = boot('TUI');
    s.tmKey('ESC');
    expect(s.tm).toBeNull();
    const text = s.grid.toText();
    expect(text).toContain('ATLAS LINEAGE :: 주메뉴');
    expect(text).not.toContain('분열 흐름');
  });

  it('나간 뒤에도 기존 명령이 그대로 돈다', () => {
    const s = boot('TUI');
    s.tmKey('ESC');
    const r = s.run('WHOIS 대우조선해양');
    expect(r.text).toContain('한화오션');
    const traced = s.run('TRACE 37');
    expect(traced.text).toContain('계열사 37곳');
    const helped = s.run('HELP');
    expect(helped.text).toContain('TUI 1998');
  });

  it('MENU 명령도 타임머신을 닫는다', () => {
    const s = boot('TUI');
    s.run('MENU');
    expect(s.tm).toBeNull();
    expect(s.grid.toText()).toContain('ATLAS LINEAGE :: 주메뉴');
  });

  it('프린터의 TXT 내려받기는 download 효과로 나간다', () => {
    const s = boot('TUI');
    s.tmKey('P');
    const r = s.run('TUI SAVE TXT');
    const dl = r.effects.find((e) => e.type === 'download');
    expect(dl && dl.type === 'download' ? dl.name : '').toMatch(/\.txt$/);
  });

  it('GAP 모달은 클릭 영역을 갖는다(마우스로도 열린다)', () => {
    const s = new TerminalSession({ repo: publicRepo, lang: 'ko' });
    s.boot('2026-11-23');
    s.run('TUI 1998');
    const gapHot = s.tmHot.find((h) => h.cmd === 'TUI GAP gap-1998-plan');
    expect(gapHot).toBeDefined();
    s.tmCommand('TUI GAP gap-1998-plan');
    expect(s.tm?.modal?.kind).toBe('gap');
    expect(s.grid.toText()).toContain('gap-event-not-entered');
  });

  it('타임머신 화면의 모든 줄이 80칸을 넘지 않는다(줄바꿈으로 화면이 밀리지 않게)', () => {
    const s = boot('TUI');
    for (const year of ['1998', '1999', '2000', '2005', '2023', '2026']) {
      s.run(`TUI ${year}`);
      const rows = s.grid.toText().split('\n');
      expect(rows).toHaveLength(25);
      for (const row of rows) expect(row.length).toBeLessThanOrEqual(80);
    }
  });

  it('영문 세션에서도 타임머신이 영어로 그려진다', () => {
    const s = new TerminalSession({ repo: fixtureRepo, lang: 'en', now: () => FIXED_NOW });
    s.boot(TODAY);
    s.run('TUI 2026');
    const text = s.grid.toText();
    expect(text).toContain('hidden story');
    expect(text).toContain(sameDayIn(2026));
  });
});
