import { describe, expect, it } from 'vitest';
import { run } from './helpers';

describe('TO 2026', () => {
  it('emits the mode effect once with year and request time', () => {
    const r = run('TO 2026');
    expect(r.result.effects).toEqual([{ type: 'mode', mode: 'modern', year: 2026, requestedAt: 1_795_000_000_000 }]);
    expect(r.screen).toMatchSnapshot();
  });
  it('lower case works the same', () => {
    expect(run('to 2026').result.effects).toHaveLength(1);
  });
  it.each(['TO 1999', 'TO', 'TO 2026 extra', 'TO 二〇二六'])('%s: message only, no effect', (cmd) => {
    const r = run(cmd);
    expect(r.result.effects).toEqual([]);
    expect(r.result.text).toContain('TO 2026만 지원합니다');
  });
});

describe('HELP', () => {
  it('Korean: six main commands first, auxiliary group after', () => {
    const r = run('HELP');
    const t = r.result.text;
    const pos = ['HELP', 'TRACE 37', 'WHOIS', 'LINEAGE', 'SOURCE', 'TO 2026', '보조 명령', 'LIST'].map((k) => t.indexOf(k));
    expect(pos.every((p) => p >= 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
    expect(r.transcript).toMatchSnapshot();
  });
  it('English', () => {
    expect(run('HELP', { lang: 'en' }).transcript).toMatchSnapshot();
  });
  it('? is HELP', () => {
    expect(run('?').result.text).toBe(run('HELP').result.text);
  });
});
