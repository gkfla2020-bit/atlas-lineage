import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { MAX_INPUT, normalizeInput, parse } from '@/lib/terminal/parser';
import { runCommand } from '@/lib/terminal/engine';
import { fixtureRepo } from './helpers';

describe('command parser', () => {
  it.each([
    ['', { kind: 'EMPTY' }],
    ['help', { kind: 'HELP' }],
    ['?', { kind: 'HELP' }],
    ['도움말', { kind: 'HELP' }],
    ['TRACE 37', { kind: 'TRACE', target: 'count', n: 37 }],
    ['  trace   41  ', { kind: 'TRACE', target: 'count', n: 41 }],
    ['TRACE -1', { kind: 'TRACE', target: 'count', n: -1 }],
    ['TRACE 37.5', { kind: 'TRACE', target: 'invalid', raw: '37.5' }],
    ['TRACE 9999999999999999', { kind: 'TRACE', target: 'invalid' }],
    ['TRACE daewoo', { kind: 'TRACE', target: 'group' }],
    ['TRACE', { kind: 'TRACE', target: 'group' }],
    ['WHOIS 대우조선해양', { kind: 'WHOIS', q: '대우조선해양' }],
    ['lineage #4', { kind: 'LINEAGE', q: '#4' }],
    ['SOURCE sed-10099961', { kind: 'SOURCE', docId: 'sed-10099961' }],
    ['TO 2026', { kind: 'TO', year: 2026 }],
    ['to 1999', { kind: 'TO', year: 1999 }],
    ['TO 2026 extra', { kind: 'TO', year: null }],
    ['LIST', { kind: 'LIST' }],
    ['EVENT 1999', { kind: 'EVENT', year: 1999 }],
    ['TRACX 1', { kind: 'UNKNOWN', suggest: 'TRACE' }],
  ])('%j', (input, expected) => {
    expect(parse(input)).toMatchObject(expected);
  });

  it('caps input at 500 characters and turns control characters into spaces', () => {
    expect([...normalizeInput('x'.repeat(2000))].length).toBe(MAX_INPUT);
    expect(normalizeInput('WHOIS\t\u0000a')).toBe('WHOIS a');
  });

  it('property: parse and runCommand never throw on any input', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 600 }), (s) => {
        parse(s);
        const out = runCommand(s, { lang: 'ko', cols: 80, repo: fixtureRepo });
        expect(out.lines.every((l) => !l.startsWith(' ?SYSTEM ERROR'))).toBe(true);
      }),
      { numRuns: 400 },
    );
  });
});
