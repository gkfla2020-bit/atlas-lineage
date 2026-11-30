import { describe, expect, it } from 'vitest';
import { stripAnsi } from '@/lib/terminal/ansi';
import { PublicRepo } from '@/lib/archive/repo';
import { displayWidth } from '@/lib/text/width';
import {
  clockFor,
  drawGap,
  drawHelp,
  drawMain,
  drawPrint,
  initialTm,
  TM_COLS,
  TM_ROWS,
  waterRun,
  FLOW_END,
  type TmCtx,
} from '@/lib/timemachine/screen';
import { buildPrintReport } from '@/lib/timemachine/tui';
import { TM_YEARS } from '@/lib/timemachine/model';

const ctx: TmCtx = {
  lang: 'ko',
  repo: PublicRepo,
  today: '2026-11-23',
  now: () => new Date(2026, 10, 23, 18, 4, 31),
};

const plain = (lines: string[]) => lines.map((l) => stripAnsi(l));
const widths = (lines: string[]) => plain(lines).map((l) => displayWidth(l));

/** 표시 열(한글·괘선 2칸) 기준으로 잘라 낸다. 클릭 영역도 열 번호다. */
function cols(text: string, start: number, end: number): string {
  let col = 0;
  let out = '';
  for (const ch of text) {
    const w = displayWidth(ch);
    if (col >= start && col + w <= end) out += ch;
    col += w;
    if (col >= end) break;
  }
  return out;
}

describe('1998 타임머신 화면', () => {
  it.each([...TM_YEARS])('%i: 24줄, 모든 줄이 80칸 안에 들어간다', (year) => {
    const out = drawMain(initialTm(year), ctx);
    expect(out.lines).toHaveLength(TM_ROWS);
    for (const w of widths(out.lines)) expect(w).toBeLessThanOrEqual(TM_COLS);
  });

  it('연도 바에 여섯 시점과 좌우 화살표가 있고 지금 시점만 반전된다', () => {
    const out = drawMain(initialTm(2005), ctx);
    const bar = plain([out.lines[0]!])[0]!;
    for (const y of TM_YEARS) expect(bar).toContain(`[${y}]`);
    expect(bar).toContain('←');
    expect(bar).toContain('→');
    // 클릭 영역: 연도 칩 여섯 + 좌우 화살표
    const years = out.hotspots.filter((h) => /^TUI \d{4}$/.test(h.cmd));
    expect(years).toHaveLength(6);
    const sel = years.find((h) => h.cmd === 'TUI 2005')!;
    expect(sel).toBeDefined();
    const chip = cols(plain([out.lines[sel.row]!])[0]!, sel.start, sel.end);
    expect(chip).toBe('[2005]');
  });

  it('시계는 해만 바뀌고 월·일은 오늘과 같다', () => {
    expect(clockFor(initialTm(1998), ctx)).toBe('1998-11-23 18:04:31');
    expect(clockFor(initialTm(2026), ctx)).toBe('2026-11-23 18:04:31');
    const row = plain([drawMain(initialTm(1999), ctx).lines[1]!])[0]!;
    expect(row).toContain('1999-11-23');
  });

  it('좌우 두 단으로 갈라지고 오른쪽은 3겹 이야기다', () => {
    const rows = plain(drawMain(initialTm(1998), ctx).lines);
    for (let r = 3; r <= 18; r++) expect(cols(rows[r]!, 45, 46)).toBe('|');
    const right = rows.slice(4, 19).map((r) => cols(r, 46, 80)).join('\n');
    expect(right).toContain('사건/현황');
    expect(right).toContain('숨은 돈·지분·행위자');
    expect(right).toContain('2026 파장 & GAP');
  });

  it('물줄기는 ░▒▓█ 로 흐르고, 다 차면 고정된다', () => {
    const full = waterRun('verified', FLOW_END);
    expect(full).toBe('░░▒▒▓█');
    const mid = waterRun('verified', 8);
    expect(mid).not.toBe(full);
    expect(waterRun('gap', 0)).toBe('............');
    const rows = plain(drawMain(initialTm(1998), ctx).lines);
    const branchRow = cols(rows[4]!, 0, 45);
    expect(branchRow).toMatch(/[░▒▓█]/);
  });

  it('[GAP] 구간은 점선 노드로 보인다', () => {
    const rows = plain(drawMain(initialTm(1998), ctx).lines);
    const gapRow = rows.find((r) => r.startsWith('[GAP]'))!;
    expect(gapRow).toBeDefined();
    expect(cols(gapRow, 0, 45)).toContain('............');
  });

  it('하단에 서울경제 1차 사료 인용과 기사 ID가 있다', () => {
    const rows = plain(drawMain(initialTm(1998), ctx).lines);
    expect(rows[20]).toContain('서울경제 / Seoul Economic Daily');
    expect(rows[20]).toContain('1999-08-27');
    expect(rows[21]).toContain('채권금융기관');
    const ids = rows.slice(20, 22).join(' ');
    expect(ids).toMatch(/sed-\d{8}/);
  });

  it('단축키 바의 여섯 가지가 모두 클릭 영역을 가진다', () => {
    const out = drawMain(initialTm(1998), ctx);
    const bar = plain([out.lines[22]!])[0]!;
    for (const label of ['F1', 'F3', 'Enter', 'P', 'S', 'Space']) expect(bar).toContain(label);
    const barHot = out.hotspots.filter((h) => h.row === 22);
    expect(barHot.map((h) => h.key)).toEqual(expect.arrayContaining(['F1', 'F3', 'Enter', 'P', 'S', 'Space']));
  });

  it('클릭 영역은 화면(80×24) 안에 있다', () => {
    const out = drawMain(initialTm(2026), ctx);
    expect(out.hotspots.length).toBeGreaterThan(10);
    for (const h of out.hotspots) {
      expect(h.row).toBeGreaterThanOrEqual(0);
      expect(h.row).toBeLessThan(TM_ROWS);
      expect(h.start).toBeGreaterThanOrEqual(0);
      expect(h.end).toBeLessThanOrEqual(TM_COLS);
      expect(h.end).toBeGreaterThan(h.start);
    }
  });

  it('GAP 모달은 이중선 상자에 사유와 수집 출처를 담는다', () => {
    const st = { ...initialTm(1998), cursor: 12, modal: { kind: 'gap' as const, branch: 'gap-1998-plan', gapIndex: 0 } };
    const out = drawGap(st, ctx);
    const rows = plain(out.lines);
    const box = rows.join('\n');
    expect(box).toContain('┌');
    expect(box).toContain('└');
    expect(box).toContain('┐');
    expect(box).toContain('┘');
    // 이중선: 바깥 상자와 안쪽 상자가 겹쳐 있다.
    expect(rows.some((r) => r.includes('│┌'))).toBe(true);
    expect(rows.some((r) => r.includes('┘│'))).toBe(true);
    expect(box).toContain('gap-event-not-entered');
    expect(box).toContain('미확인 사유');
    expect(box).toContain('수집된 출처 ID');
    expect(box).toMatch(/sed-\d{8}/);
    for (const w of widths(out.lines)) expect(w).toBeLessThanOrEqual(TM_COLS);
  });

  it('GAP 가지가 아닌 곳에서 열면 안내만 하고 상자를 열지 않는다', () => {
    const st = { ...initialTm(1998), cursor: 0, modal: { kind: 'gap' as const, branch: 'daewoo-heavy', gapIndex: 0 } };
    const box = plain(drawGap(st, ctx).lines).join('\n');
    expect(box).toContain('기록된 미확인 항목이 없습니다');
  });

  it('도움말 모달은 키 목록을 보여 준다', () => {
    const box = plain(drawHelp({ ...initialTm(1998), modal: { kind: 'help' } }, ctx).lines).join('\n');
    expect(box).toContain('키 도움말');
    expect(box).toContain('Enter');
    expect(box).toContain('TXT');
  });

  it('도트 프린터 모달은 줄 단위로 찍고 TXT 저장을 안내한다', () => {
    const st = { ...initialTm(1999), cursor: 0 };
    const report = buildPrintReport(st, ctx);
    const head = plain(drawPrint({ ...st, modal: { kind: 'print', printed: 12, printing: false } }, ctx, report).lines).join('\n');
    expect(head).toContain('도트 프린터');
    expect(head).toContain('9PIN');
    expect(head).toContain('TXT 저장');
    expect(head).toContain('ATLAS LINEAGE');
    const tail = plain(drawPrint({ ...st, modal: { kind: 'print', printed: report.length, printing: false } }, ctx, report).lines).join('\n');
    expect(tail).toContain('EOF');
    const early = drawPrint({ ...st, modal: { kind: 'print', printed: 4, printing: true } }, ctx, report);
    const earlyBox = plain(early.lines).join('\n');
    expect(earlyBox).toContain('인쇄 중');
    expect(early.hotspots.some((h) => h.cmd === 'TUI SAVE TXT')).toBe(true);
  });

  it('영문 화면도 폭을 지키고 영어 라벨을 쓴다', () => {
    const out = drawMain(initialTm(2023), { ...ctx, lang: 'en' });
    for (const w of widths(out.lines)) expect(w).toBeLessThanOrEqual(TM_COLS);
    const text = plain(out.lines).join('\n');
    expect(text).toContain('hidden story');
    expect(text).toContain('Seoul Economic Daily');
  });

  it('보고서는 시점·가지·출처를 모두 담는다', () => {
    const st = initialTm(2026);
    const report = buildPrintReport(st, ctx);
    expect(report[0]).toContain('TIMEMACHINE ARCHIVE REPORT');
    expect(report.join('\n')).toContain('2026');
    expect(report.join('\n')).toContain('한화오션');
    expect(report.join('\n')).toMatch(/en-2026-04-28-ftc-hanwha-dsme/);
    expect(report.join('\n')).toContain('EOF');
  });
});
