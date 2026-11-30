import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { BbsConnection, type TimerScheduler } from '@/backend/bbs/connection';
import { Grid, ROWS } from '@/lib/terminal/grid';
import { writeAnsi } from '@/lib/terminal/ansi';
import { publicRepo } from '../terminal/helpers';

// Spec 06 task 6.1: requirement 8.1. Whatever a visitor types over SSH or telnet, the bytes the BBS
// writes rebuild the same screen in a fresh grid (what the client shows), and rows 1 and 25 hold
// the frame whenever the time machine TUI is closed.
const NO_TIMERS: TimerScheduler = { setTimeout: () => 0, clearTimeout: () => {} };

const INPUTS = [
  'HELP\r',
  'GO MAIN\r',
  'TRACE 37\r',
  'WHOIS Daewoo Shipbuilding\r',
  'LINEAGE Daewoo Heavy Industries\r',
  'COMPARE\r',
  'CLS\r',
  'ARTICLES DAEWOO\r',
  'n',
  'q',
  '1\r',
  'zzz\r',
  '\x1bOP', // F1
  '\x1bOQ', // F2
  '\x1b[13~', // F3
  '\x1b[17~', // F6
  '\x1b[21~', // F10
  '\x0c', // Ctrl-L
  'TUI 1998\r',
  '\x1b', // Esc (leaves the TUI)
];

function connect(lang: 'ko' | 'en') {
  let bytes = '';
  const conn = new BbsConnection((s) => (bytes += s), () => {}, { repo: publicRepo, lang, fast: true, transport: 'test', now: () => 1_795_000_000_000, timers: NO_TIMERS });
  conn.start();
  return { conn, bytes: () => bytes };
}

const rowsOf = (g: Grid) => g.visibleRows().map((r) => r.map((c) => `${c.ch}${c.inverse ? '\u0001' : ''}`).join(''));

describe('frame parity: BBS bytes rebuild the session screen', () => {
  it('for random input sequences, the client screen equals the session grid; the frame holds outside the TUI', () => {
    fc.assert(
      fc.property(fc.constantFrom('ko', 'en'), fc.array(fc.constantFrom(...INPUTS), { minLength: 1, maxLength: 12 }), (lang, inputs) => {
        const { conn, bytes } = connect(lang as 'ko' | 'en');
        try {
          for (const i of inputs) conn.input(i);
          const s = (conn as unknown as { session: { grid: Grid; tm: unknown; flushAll(): void } }).session;
          const client = new Grid();
          writeAnsi(client, bytes());
          expect(rowsOf(client)).toEqual(rowsOf(s.grid));
          if (!s.tm) {
            expect(Grid.rowText(s.grid.visibleRows()[0]!).startsWith(' ATLAS-98 | ')).toBe(true);
            expect(Grid.rowText(s.grid.visibleRows()[ROWS - 1]!).startsWith(' F1 ')).toBe(true);
          }
        } finally {
          conn.close();
        }
      }),
      { numRuns: 40 },
    );
  });
});
