/**
 * 80칸 화면에서 명령 출력 한 줄은 79칸 이하여야 한다(80칸째에서 화면이 저절로 줄을 넘겨 글자 하나가 다음 줄로 떨어진다).
 * 2026-11-25: 영어 EVENT 제목 9건과 TRACE daewoo 나무 6줄이 79칸을 넘던 것을 고쳤다.
 */
import { describe, expect, it } from 'vitest';
import { runCommand } from '@/lib/terminal/engine';
import { PublicRepo } from '@/lib/archive/repo';
import { daewoo } from '@/lib/archive/load';
import { displayWidth } from '@/lib/text/width';
import { FIXED_TODAY } from './helpers';

const plain = (s: string) => s.replace(/\x1b\]8;;[^\x07]*\x07/g, '').replace(/\x1b\[[0-9;]*m/g, '');
const years = [...new Set(daewoo.events.map((e) => Number(e.date.slice(0, 4))))];
const commands = [...years.map((y) => `EVENT ${y}`), 'TRACE daewoo', 'TRACE 37', 'LIST', 'GAPS', 'HELP'];

describe('no output line is wider than 79 columns', () => {
  for (const lang of ['en', 'ko'] as const) {
    it(lang, () => {
      const wide = commands.flatMap((c) =>
        runCommand(c, { lang, cols: 80, repo: PublicRepo, today: FIXED_TODAY } as never)
          .lines.map(plain)
          .filter((l) => displayWidth(l) > 79)
          .map((l) => `${c}: ${l}`),
      );
      expect(wide).toEqual([]);
    });
  }
});
