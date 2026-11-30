import { describe, expect, it } from 'vitest';
import {
  DIAL_NUMBER,
  DTMF,
  HANGUP_LEAD_MS,
  MODEM_CONNECT_DELAY_MS,
  MODEM_SEGMENTS,
  MODEM_SOUND_END_MS,
  MODEM_TOTAL_MS,
  modemEndMs,
  modemSegments,
} from '@/lib/terminal/modem';
import { parse } from '@/lib/terminal/parser';
import { publicRepo, run } from './helpers';

describe('modem connect sound score', () => {
  const tones = MODEM_SEGMENTS.filter((s) => s.kind === 'tone');

  it('dials 1998 with the standard DTMF pairs, in order', () => {
    const dtmf = tones.filter((s) => s.kind === 'tone' && s.freqs.length === 2 && s.freqs[0]! >= 697 && s.freqs[0]! <= 941);
    expect(dtmf.map((s) => (s.kind === 'tone' ? s.freqs : []))).toEqual([...DIAL_NUMBER].map((d) => DTMF[d]));
    expect(DTMF['1']).toEqual([697, 1209]);
    expect(DTMF['9']).toEqual([852, 1477]);
    expect(DTMF['8']).toEqual([852, 1336]);
    const starts = dtmf.map((s) => s.at);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
  });

  it('has the dial tone first, the 2100 Hz answer tone with phase reversals, then both V.22bis carriers', () => {
    const first = MODEM_SEGMENTS.reduce((a, b) => (b.at < a.at ? b : a));
    expect(first.kind === 'tone' && first.freqs).toEqual([350, 440]);
    const ans = tones.find((s) => s.kind === 'tone' && s.freqs[0] === 2100);
    expect(ans && ans.kind === 'tone' && ans.flipEvery).toBe(450);
    const high = tones.find((s) => s.kind === 'tone' && s.freqs[0] === 2400);
    const low = tones.find((s) => s.kind === 'tone' && s.freqs[0] === 1200);
    expect(high && ans && high.at > ans.at + ans.dur - 1).toBe(true);
    expect(low && high && low.at > high.at).toBe(true);
    const noises = MODEM_SEGMENTS.filter((s) => s.kind === 'noise');
    expect(noises.some((n) => n.kind === 'noise' && n.center === 1200)).toBe(true);
    expect(noises.some((n) => n.kind === 'noise' && n.center === 2400)).toBe(true);
  });

  it('stays short and quiet: under 9 seconds, every gain at most 0.1', () => {
    expect(MODEM_TOTAL_MS).toBeGreaterThan(MODEM_SOUND_END_MS);
    expect(MODEM_TOTAL_MS).toBeLessThan(9000);
    for (const s of MODEM_SEGMENTS) {
      if (s.kind !== 'click') expect(s.dur).toBeGreaterThan(0);
      expect(s.gain).toBeLessThanOrEqual(0.1);
      expect(s.at).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('redial to 2026 (F5)', () => {
  const dtmfOf = (segs: ReturnType<typeof modemSegments>) =>
    segs.filter((s) => s.kind === 'tone' && s.freqs.length === 2 && s.freqs[0]! >= 697 && s.freqs[0]! <= 941).map((s) => (s.kind === 'tone' ? s.freqs : []));

  it('presses 2-0-2-6, not 1998', () => {
    expect(dtmfOf(modemSegments('2026', { hangup: true }))).toEqual([DTMF['2'], DTMF['0'], DTMF['2'], DTMF['6']]);
    expect(dtmfOf(modemSegments())).toEqual([...DIAL_NUMBER].map((d) => DTMF[d]));
  });

  it('starts with a hang-up click, then shifts the whole dial by the lead', () => {
    const plain = modemSegments('2026');
    const redial = modemSegments('2026', { hangup: true });
    expect(redial[0]).toEqual({ kind: 'click', at: 0, gain: 0.06 });
    expect(redial).toHaveLength(plain.length + 1);
    expect(modemEndMs(redial) - modemEndMs(plain)).toBe(HANGUP_LEAD_MS);
    expect(modemEndMs(redial) + MODEM_CONNECT_DELAY_MS).toBeLessThan(9000);
  });

  it('ignores characters that are not digits', () => {
    expect(dtmfOf(modemSegments('2-0 2x6'))).toEqual([DTMF['2'], DTMF['0'], DTMF['2'], DTMF['6']]);
  });
});

describe('DIAL command', () => {
  it('ATDT, DIAL and 접속음 all parse to DIAL', () => {
    for (const w of ['DIAL', 'dial', 'ATDT', 'atdt 1998', '접속음']) expect(parse(w).kind).toBe('DIAL');
  });

  it('prints the modem lines and emits the dial effect', () => {
    const r = run('ATDT', { repo: publicRepo, lang: 'en' }).result;
    expect(r.effects).toContainEqual({ type: 'dial' });
    expect(r.text).toContain('ATDT 1998');
  });
});
