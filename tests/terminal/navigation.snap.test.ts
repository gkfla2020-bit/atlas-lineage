import { describe, expect, it } from 'vitest';
import { CPS, HANDSHAKE, PAGE_LINES, TerminalSession } from '@/lib/terminal/session';
import { stripAnsi } from '@/lib/terminal/ansi';
import { FIXED_TODAY, fixtureRepo, run } from './helpers';

const session = (fast = true) => new TerminalSession({ repo: fixtureRepo, lang: 'ko', fast, now: () => 0 });

describe('GO and the main menu', () => {
  it('boot shows banner + main menu on one 25-line screen', () => {
    const s = session();
    s.boot(FIXED_TODAY);
    expect(s.grid.scrollbackLength).toBe(0);
    expect(s.grid.toText()).toContain(FIXED_TODAY); // 배너 날짜 = 고정 시각에서 계산한 날짜
    expect(s.grid.toText()).toContain('ATLAS LINEAGE :: 주메뉴');
    expect(s.menu).toHaveLength(8); // 2026-12-01: 1. 오늘 이름으로 찾기 · 2. 이야기 (명령어 전체는 F1)
    expect(s.menu![0]).toBe('GO WHOIS');
    expect(s.menu![1]).toBe('STORY 1998');
    expect(s.grid.toText()).toMatchSnapshot();
  });

  it('a bare number selects the menu item', () => {
    const s = session();
    s.boot(FIXED_TODAY);
    const r = s.run('6');
    expect(r.ran).toBe('GO US');
    expect(r.text).toContain('한국 vs 미국');
  });

  it('GO codes and GO <number> reach the same screens', () => {
    expect(run('GO DAEWOO').result.text).toBe(run('TRACE 37').result.text);
    expect(run('GO 3').result.text).toBe(run('TRACE 37').result.text);
    // 2026-12-01: item 1 starts from today's name, item 2 is the story with the line drop
    expect(run('GO 1').result.text).toBe(run('GO WHOIS').result.text);
    expect(run('GO 2').result.text).toBe(run('STORY 1998').result.text);
    expect(run('GO STORY').result.text).toBe(run('STORY 1998').result.text);
    expect(run('GO 2026').result.effects).toEqual([{ type: 'mode', mode: 'modern', year: 2026, requestedAt: 1_795_000_000_000 }]);
    expect(run('GO NOWHERE').result.text).toContain('없는 코드');
  });

  it('GO WHOIS lists companies; a number opens WHOIS for it', () => {
    const s = session();
    const list = s.run('GO WHOIS');
    expect(list.text).toContain('회사 고르기');
    const r = s.run('6');
    expect(r.ran).toBe('WHOIS #6');
    expect(r.text).toContain('한화오션');
  });

  it('TRACE 37 row numbers open WHOIS for that row', () => {
    const s = session();
    s.run('TRACE 37');
    const r = s.run('2');
    expect(r.ran).toBe('WHOIS #4');
    expect(r.text).toContain('대우중공업');
  });

  it('a number without a list on screen says so', () => {
    expect(run('3').result.text).toContain('고를 목록이 없습니다');
  });
});

describe('[N]/[P]/[Q] paging', () => {
  it('long output is split into pages of 23 lines', () => {
    const s = session();
    const r = s.run('TRACE 37');
    expect(r.pages).toBeGreaterThan(1);
    expect(s.pager?.index).toBe(0);
    const page1 = s.grid.toText();
    expect(s.key('N')).toBe(true);
    expect(s.pager?.index).toBe(1);
    expect(s.grid.toText()).not.toBe(page1);
    expect(s.key('P')).toBe(true);
    expect(s.pager?.index).toBe(0);
    expect(s.key('Q')).toBe(true);
    expect(s.pager).toBeNull();
    expect(s.grid.toText().trimEnd().endsWith('ATLAS>')).toBe(true);
  });

  it('every page fits the 25-row screen', () => {
    const s = session();
    const r = s.run('LINEAGE 대우중공업');
    for (let i = 0; i < r.pages; i++) {
      expect(s.pager ? s.pager.pages[s.pager.index]!.length : 0).toBeLessThanOrEqual(PAGE_LINES);
      if (i < r.pages - 1) s.key('N');
    }
  });

  it('typing a letter closes the pager and starts a new command line', () => {
    const s = session();
    s.run('TRACE 37');
    s.key('W');
    expect(s.pager).toBeNull();
    expect(s.input).toBe('W');
  });

  it('snapshot: last page of TRACE 37', () => {
    const s = session();
    const r = s.run('TRACE 37');
    for (let i = 1; i < r.pages; i++) s.key('N');
    expect(s.grid.toText()).toMatchSnapshot();
  });
});

describe('2400 bps streaming and FAST', () => {
  it('2400 bps writes 240 characters per second; lookup itself is immediate', () => {
    const s = session(false);
    s.prompt();
    s.flushAll();
    s.type('HELP');
    const r = s.submit();
    expect(r.ms).toBeLessThan(300);
    expect(s.busy).toBe(true);
    const total = s.pendingMs();
    expect(total).toBeGreaterThan(1000);
    s.pump(CPS); // 1초 분량
    expect(s.busy).toBe(true);
    expect(Math.round(s.pendingMs())).toBe(Math.round(total - 1000));
  });

  it('any key (Skip) writes the rest at once; FAST writes immediately', () => {
    const s = session(false);
    s.type('HELP');
    s.submit();
    expect(s.busy).toBe(true);
    s.key('x');
    expect(s.busy).toBe(false);
    const f = session(true);
    f.type('HELP');
    f.submit();
    expect(f.busy).toBe(false);
  });

  it('SPEED FAST / SPEED 2400 switch the mode', () => {
    const s = session(false);
    s.run('SPEED FAST');
    expect(s.fast).toBe(true);
    s.run('SPEED 2400');
    expect(s.fast).toBe(false);
  });

  it('streamed output ends identical to FAST output', () => {
    const a = session(false);
    const b = session(true);
    for (const s of [a, b]) {
      s.type('WHOIS 대우조선해양');
      s.submit();
    }
    while (a.pump(7)) {
      /* 7글자씩 */
    }
    expect(a.grid.toText()).toBe(b.grid.toText());
  });

  it('handshake script dials and connects at 2400', () => {
    expect(HANDSHAKE.map((h) => h.text)).toEqual(['ATZ', 'OK', 'ATDT 1998', 'CONNECT 2400']);
  });
});

describe('summary header and entity/business tags', () => {
  it('WHOIS starts with owner changes, years, fate, source count', () => {
    const t = stripAnsi(run('WHOIS 대우조선해양').result.text).split('\n');
    expect(t[1]).toMatch(/요약\s+손바뀜 2회 \| 25년 \(1998-2023\) \| 1998 법인: 매각 \| 근거 사료 \d+건/);
    expect(t[2]).toContain('2026 아직 여기에: 한화오션');
  });

  it('LINEAGE tags each step [법인] or [사업]; a split shell shows business branches', () => {
    const r = run('LINEAGE 대우중공업').result.text;
    expect(r).toContain('1998 법인: 청산');
    expect(r).toMatch(/사업 \d갈래로 승계/);
    expect(r).toMatch(/\[법인\] 워크아웃/);
    expect(r).toMatch(/\[사업\] 갈래 :: 대우조선해양/);
    expect(r).toMatch(/\[사업\] 분할/);
  });

  it('English labels', () => {
    const r = run('LINEAGE 대우중공업', { lang: 'en' }).result.text;
    expect(r).toContain('[ENTITY]');
    expect(r).toContain('[BUSINESS]');
    expect(r).toMatch(/Owner changes: \d+ · 1998–\d{4} \(\d+ yrs?\)/);
  });
});
