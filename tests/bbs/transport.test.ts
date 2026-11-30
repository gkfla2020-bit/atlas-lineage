import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { VtRenderer } from '@/lib/terminal/vt';
import { KeyDecoder } from '@/lib/terminal/keys';
import { TerminalSession } from '@/lib/terminal/session';
import { TelnetFilter } from '@/backend/bbs/telnet';
import { FIXED_TODAY, fixtureRepo } from '../terminal/helpers';
import { VtScreen } from './vt-screen';
import { unicodeWidth } from '@/lib/text/width';
import type { Grid } from '@/lib/terminal/grid';

/** 칸 위치 그대로의 화면 글자열. 전각 꼬리는 유니코드 2칸 글자면 '', 아니면 빈칸(원격 터미널이 그 칸을 건너뜀). */
function cellsText(g: Grid): string {
  return g
    .visibleRows()
    .map((row) =>
      row
        .map((c, i) => (c.wideTail ? (unicodeWidth(row[i - 1]!.ch) === 2 ? '' : ' ') : c.ch))
        .join('')
        .replace(/\s+$/, ''),
    )
    .join('\n');
}

/** 웹 그리드의 화면 글자열과, VT 출력을 받은 원격 화면이 같은지 */
function parity(cmds: string[]) {
  const s = new TerminalSession({ repo: fixtureRepo, lang: 'ko', fast: true, now: () => 0 });
  const vt = new VtRenderer();
  const remote = new VtScreen();
  s.boot(FIXED_TODAY);
  remote.feed(vt.render(s.grid));
  expect(remote.text()).toBe(cellsText(s.grid));
  for (const c of cmds) {
    s.run(c);
    remote.feed(vt.render(s.grid)); // 달라진 칸만 보낸다
    expect(remote.text(), c).toBe(cellsText(s.grid));
  }
}

describe('transport parity: the remote screen equals the web grid', () => {
  it('Korean-heavy commands, diff rendering after each', () => {
    parity(['WHOIS 대우조선해양', 'LINEAGE 대우중공업', 'TRACE 37', 'GO US', 'SOURCE sed-10099961', 'HELP']);
  });
  it('wide CP949 symbols (·, ㈜) stay aligned whatever the terminal width for them', () => {
    parity(['TRACE 37', 'WHOIS ㈜대우']);
  });
  it('property: any typed text then Enter', () => {
    fc.assert(
      fc.property(fc.array(fc.string({ maxLength: 30 }), { maxLength: 4 }), (cmds) => parity(cmds)),
      { numRuns: 40 },
    );
  });
  it('unchanged screen sends nothing', () => {
    const s = new TerminalSession({ fast: true });
    s.boot(FIXED_TODAY);
    const vt = new VtRenderer();
    vt.render(s.grid);
    expect(vt.render(s.grid)).toBe('');
  });
});

describe('key decoder', () => {
  it('Enter once for CR, CRLF, CRNUL and LF; arrows, PgUp/PgDn, F2, backspace', () => {
    const d = new KeyDecoder();
    const ks = (s: string) => d.feed(s).map((k) => (k.k === 'text' ? `t:${k.text}` : k.k === 'fkey' ? k.key.toLowerCase() : k.k));
    expect(ks('HELP\r\n')).toEqual(['t:HELP', 'enter']);
    expect(ks('a\r\0b\n')).toEqual(['t:a', 'enter', 't:b', 'enter']);
    expect(ks('\x1b[A\x1b[B\x1b[5~\x1b[6~\x1bOQ\x7f\x08')).toEqual(['up', 'down', 'pgup', 'pgdn', 'f2', 'backspace', 'backspace']);
    expect(ks('대우\x1b[99Zx\x03')).toEqual(['t:대우', 't:x', 'ctrl-c']);
  });
});

describe('telnet IAC filter', () => {
  it('strips negotiation, keeps data, reports NAWS', () => {
    let size: number[] = [];
    const f = new TelnetFilter((c, r) => (size = [c, r]));
    const buf = Buffer.from([255, 251, 31, 72, 255, 250, 31, 0, 120, 0, 30, 255, 240, 73, 255, 255, 13, 0]);
    expect([...f.feed(buf)]).toEqual([72, 73, 255, 13, 0]);
    expect(size).toEqual([120, 30]);
  });
  it('handles a sequence split across packets', () => {
    let size: number[] = [];
    const f = new TelnetFilter((c, r) => (size = [c, r]));
    expect([...f.feed(Buffer.from([65, 255]))]).toEqual([65]);
    expect([...f.feed(Buffer.from([250, 31, 0, 80, 0]))]).toEqual([]);
    expect([...f.feed(Buffer.from([25, 255, 240, 66]))]).toEqual([66]);
    expect(size).toEqual([80, 25]);
  });
});
describe('BBS input while a page is open', () => {
  it('a whole command sent at once (BYE) is not cut to its first letter', async () => {
    const { BbsConnection } = await import('@/backend/bbs/connection');
    let ended = false;
    const conn = new BbsConnection(() => {}, () => (ended = true), { repo: fixtureRepo, lang: 'ko', fast: true, transport: 'test' });
    conn.start();
    conn.input('LINEAGE #1\r');
    expect(conn.session.pager, 'LINEAGE #1 should need more than one page').not.toBeNull();
    conn.input('BYE\r');
    await new Promise((r) => setTimeout(r, 300));
    expect(ended).toBe(true);
    conn.close();
  });
});
