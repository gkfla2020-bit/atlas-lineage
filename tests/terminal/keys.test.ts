import { describe, expect, it } from 'vitest';
import { KeyDecoder } from '@/lib/terminal/keys';

// Spec 06 task 3.1: requirement 4.1. Function keys arrive as SS3 or CSI sequences depending on the client.
const fkeys = (s: string) =>
  new KeyDecoder()
    .feed(s)
    .map((k) => (k.k === 'fkey' ? k.key : k.k === 'text' ? `t:${k.text}` : k.k));

describe('KeyDecoder function keys', () => {
  it('F1-F4 in the SS3 form (xterm, macOS Terminal)', () => {
    expect(fkeys('\x1bOP\x1bOQ\x1bOR\x1bOS')).toEqual(['F1', 'F2', 'F3', 'F4']);
  });

  it('F1-F6 and F10 in the CSI form (PuTTY, VT220-style clients)', () => {
    expect(fkeys('\x1b[11~\x1b[12~\x1b[13~\x1b[14~\x1b[15~\x1b[17~\x1b[21~')).toEqual(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F10']);
  });

  it('F1-F5 from the Linux console, and Shift+F2 as F2', () => {
    expect(fkeys('\x1b[[A\x1b[[B\x1b[[C\x1b[[D\x1b[[E\x1b[1;2Q')).toEqual(['F1', 'F2', 'F3', 'F4', 'F5', 'F2']);
  });

  it('keys not on the bar (F7, F8, F9, F11, F12) are dropped, typing around them survives', () => {
    expect(fkeys('a\x1b[18~b\x1b[19~\x1b[20~\x1b[23~\x1b[24~c')).toEqual(['t:a', 't:b', 't:c']);
  });
});
