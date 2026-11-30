import { describe, expect, it } from 'vitest';
import { stripAnsi } from '@/lib/terminal/ansi';
import { PublicRepo } from '@/lib/archive/repo';
import { initialTm, FLOW_END, type TmCtx } from '@/lib/timemachine/screen';
import { buildPrintReport, tmApply, type TmRunCtx } from '@/lib/timemachine/tui';
import { TM_YEARS } from '@/lib/timemachine/model';

const ctx: TmRunCtx = {
  lang: 'ko',
  repo: PublicRepo,
  today: '2026-11-23',
  now: () => new Date(2026, 10, 23, 18, 4, 31),
  run: (cmd) => [`> ${cmd}`],
};

/** 물줄기가 다 찬, 안정된 1998 화면에서 시작한다. */
const start = () => {
  const entered = tmApply({ ...initialTm(1998) }, '', ctx).state!;
  return tmApply(entered, 'KEY FLOW_END', ctx).state!;
};
const key = (state: ReturnType<typeof start>, k: string) => tmApply(state, `KEY ${k}`, ctx);
const text = (lines: string[]) => lines.map(stripAnsi).join('\n');

describe('1998 타임머신 키·명령', () => {
  it('처음 열면 1998이고 물줄기가 흐르기 시작한다', () => {
    const r = tmApply({ ...initialTm(1998), flow: 0, flowing: true }, '', ctx);
    expect(r.state?.year).toBe(1998);
    expect(r.state?.flow).toBe(0);
    expect(r.state?.flowing).toBe(true);
  });

  it('←→로 여섯 시점을 오가고 양 끝에서는 안내만 한다', () => {
    let s = start();
    s = key(s, 'LEFT').state!;
    expect(s.year).toBe(1998);
    expect(s.flash?.ko).toContain('1998');
    for (const y of [1999, 2000, 2005, 2023, 2026]) {
      const r = key(s, 'RIGHT');
      s = r.state!;
      expect(s.year).toBe(y);
      expect(s.flowing).toBe(true); // 시점에 들어가면 물이 다시 흐른다
      expect(r.effects.some((e) => e.type === 'flash')).toBe(true);
      expect(r.effects.some((e) => e.type === 'sound' && e.cue === 'beep')).toBe(true);
    }
    s = key(s, 'RIGHT').state!;
    expect(s.year).toBe(2026);
    expect(s.flash?.ko).toContain('2026');
  });

  it('Space는 2026으로 바로 간다', () => {
    expect(key(start(), 'SPACE').state?.year).toBe(2026);
  });

  it('↑↓은 가지를 고르고 끝에서 처음으로 돌아온다', () => {
    let s = start();
    const count = 13; // 1998 프레임의 가지 수
    s = key(s, 'UP').state!;
    expect(s.cursor).toBe(count - 1);
    s = key(s, 'DOWN').state!;
    expect(s.cursor).toBe(0);
    s = key(s, 'DOWN').state!;
    expect(s.cursor).toBe(1);
  });

  it('Enter는 물을 다시 흘리고 FLOW_TICK이 채운다', () => {
    let s = key(start(), 'ENTER').state!;
    expect(s.flowing).toBe(true);
    expect(s.flow).toBe(0);
    for (let i = 0; i < 4; i++) s = key(s, 'FLOW_TICK').state!;
    expect(s.flow).toBe(4);
    for (let i = 0; i < FLOW_END; i++) s = key(s, 'FLOW_TICK').state!;
    expect(s.flow).toBe(FLOW_END);
    expect(s.flowing).toBe(false);
  });

  it('S는 소리를 켜고 끄며 설정을 알린다', () => {
    const on = key(start(), 'S');
    expect(on.state?.sound).toBe(true);
    expect(on.effects.some((e) => e.type === 'sound-state' && e.on)).toBe(true);
    const off = key(on.state!, 'S');
    expect(off.state?.sound).toBe(false);
    expect(off.effects.some((e) => e.type === 'sound-state' && !e.on)).toBe(true);
  });

  it('F1 도움말은 Esc로 닫는다', () => {
    const help = key(start(), 'F1');
    expect(help.state?.modal?.kind).toBe('help');
    expect(text(help.lines)).toContain('키 도움말');
    expect(key(help.state!, 'ESC').state?.modal).toBeNull();
  });

  it('Esc는 열린 모달이 없으면 타임머신을 나간다', () => {
    const r = key(start(), 'ESC');
    expect(r.state).toBeNull();
    expect(r.effects.some((e) => e.type === 'tui' && !e.on)).toBe(true);
  });

  it('P는 도트 프린터를 열고 한 번에 두 줄씩 찍는다', () => {
    const r = key(start(), 'P');
    expect(r.state?.modal?.kind).toBe('print');
    expect(r.effects.some((e) => e.type === 'sound' && e.cue === 'modem')).toBe(true);
    const one = key(r.state!, 'PRINT_TICK');
    expect(one.state?.modal?.kind === 'print' && one.state.modal.printed).toBe(2);
    const total = buildPrintReport(one.state!, ctx).length;
    let s = one.state!;
    for (let i = 0; i < total; i++) s = key(s, 'PRINT_TICK').state!;
    expect(s.modal?.kind === 'print' && s.modal.printed).toBe(total);
    expect(s.modal?.kind === 'print' && s.modal.printing).toBe(false);
  });

  it('TXT 저장은 .txt 파일을 내려보내는 효과를 낸다', () => {
    const r = tmApply(key(start(), 'P').state!, 'SAVE TXT', ctx);
    const dl = r.effects.find((e) => e.type === 'download');
    expect(dl).toBeDefined();
    if (dl && dl.type === 'download') {
      expect(dl.name).toMatch(/^atlas-1998-timemachine-1998-.*\.txt$/);
      expect(dl.text).toContain('TIMEMACHINE ARCHIVE REPORT');
      expect(dl.text.endsWith('\n')).toBe(true);
    }
  });

  it('[GAP] 가지에서 G는 사유·출처 모달을 열고, 보통 가지에서는 안내만 한다', () => {
    const s = { ...start(), cursor: 12 }; // 1998 프레임의 GAP 가지
    const r = key(s, 'GAP');
    expect(r.state?.modal?.kind).toBe('gap');
    expect(text(r.lines)).toContain('gap-event-not-entered');
    const plainBranch = key({ ...start(), cursor: 0 }, 'GAP');
    expect(plainBranch.state?.modal).toBeNull();
    expect(plainBranch.state?.flash?.ko).toContain('[GAP]');
  });

  it('F3은 WHOIS 검색을 열고, 입력한 이름은 WHOIS로 실행된다', () => {
    const opened = key(start(), 'F3');
    expect(opened.state?.modal?.kind).toBe('whois');
    expect(opened.state?.typing).toBe(true);
    const ran = tmApply(opened.state!, 'WHOIS 대우조선해양', ctx);
    expect(ran.state?.modal?.kind).toBe('whois');
    if (ran.state?.modal?.kind === 'whois') expect(ran.state.modal.lines[0]).toContain('WHOIS 대우조선해양');
  });

  it('명령줄: GO 2005는 시점을 옮기고, MENU는 타임머신을 나간다', () => {
    const go = tmApply(start(), 'CMD GO 2005', ctx);
    expect(go.state?.year).toBe(2005);
    const bad = tmApply(start(), 'CMD GO 2001', ctx);
    expect(bad.state?.year).toBe(1998);
    expect(bad.state?.flash?.ko).toContain('2001');
    expect(tmApply(start(), 'CMD MENU', ctx).state).toBeNull();
    expect(tmApply(start(), 'OFF', ctx).state).toBeNull();
  });

  it('명령줄의 다른 명령은 읽기 모달로 보여 준다', () => {
    const r = tmApply(start(), 'CMD TRACE 37', ctx);
    expect(r.state?.modal?.kind).toBe('reader');
    expect(text(r.lines)).toContain('TRACE 37');
    // ↑↓로 스크롤해도 닫히지 않는다
    const scrolled = key(r.state!, 'DOWN');
    expect(scrolled.state?.modal?.kind).toBe('reader');
    expect(key(scrolled.state!, 'ESC').state?.modal).toBeNull();
  });

  it('연도 바로 없는 해는 안내한다', () => {
    const r = tmApply(start(), '2010', ctx);
    expect(r.state?.year).toBe(1998);
    expect(r.state?.flash?.ko).toContain('2010');
    for (const y of TM_YEARS) expect(tmApply(start(), String(y), ctx).state?.year).toBe(y);
  });

  it('클릭(SEL)도 같은 상태를 만든다', () => {
    const r = tmApply(start(), 'SEL 3', ctx);
    expect(r.state?.cursor).toBe(3);
    expect(tmApply(start(), 'SEL 99', ctx).state?.cursor).toBe(0);
  });

  it('도움말은 아무 키로나 닫히고, 그 키가 화면 동작으로 새지 않는다', () => {
    const help = key(start(), 'F1').state!;
    const after = key(help, 'ENTER');
    expect(after.state?.modal).toBeNull();
    expect(after.state?.flowing).toBe(false); // Enter가 물주기로 새지 않았다
  });
});
