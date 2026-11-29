import { describe, expect, it } from 'vitest';
import { PublicRepo } from '@/lib/archive/repo';
import { patchPulses, pulseText, type StoryPulse } from '@/lib/terminal/pulse';
import { run } from './helpers';

describe('story pulses (web-only signal motion)', () => {
  it('pulseText keeps the length, starts at the 1998 side and grows to the arrow end, then holds', () => {
    const seen = new Set<string>();
    for (let t = 0; t < 320 * 8; t += 320) {
      const s = pulseText('live', '===>', t);
      expect(s).toHaveLength(4);
      seen.add(s);
    }
    expect([...seen].sort()).toEqual(['=>  ', '==> ', '===>', '>   '].sort());
    expect(pulseText('live', '===>', 320 * 3)).toBe('===>');
    expect(pulseText('last', '--->', 0)).toBe('>   ');
  });

  it('every reported pulse sits on its connector text in the real grid (cell columns, wide glyphs included)', () => {
    const r = run('STORY 2026', { repo: PublicRepo, lang: 'en' });
    const pulses = (r.result.effects.find((e) => e.type === 'story') as { pulses: StoryPulse[] }).pulses;
    expect(pulses.length).toBeGreaterThan(0);
    const rows = r.session.grid.visibleRows();
    for (const p of pulses) {
      const here = rows[p.row]!.slice(p.col, p.col + p.text.length).map((c) => c.ch).join('');
      expect(here).toBe(p.text);
    }
    expect(pulses.every((p) => p.state === 'live' || p.state === 'last')).toBe(true);
  });

  it('patches only the connector cells on a copy and leaves the grid untouched', () => {
    const r = run('STORY 2026', { repo: PublicRepo, lang: 'en' });
    const pulses = (r.result.effects.find((e) => e.type === 'story') as { pulses: StoryPulse[] }).pulses;
    const rows = r.session.grid.visibleRows();
    const snap = rows.map((l) => l.map((c) => c.ch));
    const a = patchPulses(rows, pulses, 0);
    const b = patchPulses(rows, pulses, 320 * 3);
    expect(a.ok && b.ok).toBe(true);
    // 두 시각의 그림은 연결선 칸(21-24)에서만 다르다
    let differs = false;
    a.rows.forEach((line, i) =>
      line.forEach((cell, c) => {
        if (cell.ch !== b.rows[i]![c]!.ch) {
          differs = true;
          expect(c >= 21 && c < 25).toBe(true);
        }
      }),
    );
    expect(differs).toBe(true);
    // 원본 격자는 그대로
    expect(r.session.grid.visibleRows().map((l) => l.map((c) => c.ch))).toEqual(snap);
  });

  it('stops (ok=false) when the screen text no longer matches, e.g. after another command', () => {
    const r = run('STORY 2026', { repo: PublicRepo, lang: 'en' });
    const pulses = (r.result.effects.find((e) => e.type === 'story') as { pulses: StoryPulse[] }).pulses;
    const moved: StoryPulse = { ...pulses[0]!, text: 'XXXX' };
    expect(patchPulses(r.session.grid.visibleRows(), [moved], 0).ok).toBe(false);
  });
});
