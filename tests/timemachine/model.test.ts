import { describe, expect, it } from 'vitest';
import { daewoo } from '@/lib/archive/load';
import {
  defaultBranchIndex,
  frameFor,
  nameAt,
  sourcesOf,
  TM_FRAMES,
  TM_YEARS,
  yearIndex,
  type TmYear,
} from '@/lib/timemachine/model';

const sourceIds = new Set(daewoo.sources.map((s) => s.id));
const eventIds = new Set(daewoo.events.map((e) => e.id));
const gapIds = new Set(daewoo.gaps.map((g) => g.id));
const affiliateIds = new Set(daewoo.affiliates.map((a) => a.id));

describe('1998 타임머신 자료', () => {
  it('여섯 시점이 정해진 순서로 있다', () => {
    expect(TM_YEARS).toEqual([1998, 1999, 2000, 2005, 2023, 2026]);
    expect(TM_FRAMES.map((f) => f.year)).toEqual([...TM_YEARS]);
    expect(yearIndex(2005)).toBe(3);
    expect(yearIndex(1998)).toBe(0);
  });

  it('모든 가지가 아카이브의 사건·회사·GAP만 가리킨다', () => {
    for (const frame of TM_FRAMES) {
      expect(frame.branches.length, `${frame.year} rows fit the 15-line pane`).toBeLessThanOrEqual(15);
      for (const b of frame.branches) {
        for (const id of b.eventIds) expect(eventIds.has(id), `${frame.year} ${b.key} event ${id}`).toBe(true);
        for (const id of b.gapIds ?? []) expect(gapIds.has(id), `${frame.year} ${b.key} gap ${id}`).toBe(true);
        if (b.affiliateId) expect(affiliateIds.has(b.affiliateId), `${frame.year} ${b.key} affiliate`).toBe(true);
      }
    }
  });

  it('가지마다 근거 기사가 하나 이상 있다', () => {
    for (const frame of TM_FRAMES) {
      for (const b of frame.branches) {
        expect(sourcesOf(b).length, `${frame.year} ${b.key}`).toBeGreaterThan(0);
        expect(sourceIds.has(b.leadSource), `${frame.year} ${b.key} lead ${b.leadSource}`).toBe(true);
      }
    }
  });

  it('사실(fact)의 출처 ID는 모두 기사이거나 GAP 기록이다', () => {
    for (const frame of TM_FRAMES) {
      for (const b of frame.branches) {
        for (const f of [...b.money, ...b.after]) {
          expect(f.sources.length, `${frame.year} ${b.key}`).toBeGreaterThan(0);
          for (const id of f.sources) {
            expect(sourceIds.has(id) || gapIds.has(id), `${frame.year} ${b.key} → ${id}`).toBe(true);
          }
        }
      }
    }
  });

  it('1999년 가지는 공정위 1998 목록의 워크아웃 12개사와 같다', () => {
    const workout = daewoo.affiliates.filter((a) => a.workout1999).map((a) => a.id);
    const frame = frameFor(1999);
    const inFrame = frame.branches.map((b) => b.affiliateId).filter((id): id is string => !!id);
    for (const id of workout) expect(inFrame, `${id} missing from the 1999 frame`).toContain(id);
    expect(frame.counter.ko).toContain('12');
    expect(frame.counter.ko).toContain('워크아웃');
  });

  it('생존 카운터는 데이터의 수치를 쓴다', () => {
    expect(frameFor(1998).counter.ko).toContain('41');
    expect(frameFor(2005).counter.ko).toContain('23조');
    expect(frameFor(2026).counter.ko).toContain('GAP');
    expect(frameFor(2026).note.ko).toContain('22조9,465억');
  });

  it('시대별 표기: 1998~2000은 당시 이름, 2023~2026은 오늘 이름', () => {
    const heavy = frameFor(1998).branches.find((b) => b.key === 'daewoo-heavy')!;
    expect(nameAt(heavy, 1998)).toBe('대우중공업㈜');
    expect(nameAt(heavy, 2000)).toBe('대우중공업㈜');
    const ship = frameFor(1998).branches.find((b) => b.key === 'heavy-ship')!;
    expect(nameAt(ship, 1998)).toBe('조선해양부문');
    expect(nameAt(ship, 2005)).toBe('대우조선해양');
    expect(nameAt(ship, 2023)).toBe('한화오션');
    expect(nameAt(ship, 2026)).toBe('한화오션');
  });

  it('GAP 가지는 [GAP] 기록과 사유를 들고 있다', () => {
    const gaps = TM_FRAMES.flatMap((f) => f.branches.filter((b) => b.kind === 'gap').map((b) => ({ year: f.year, b })));
    expect(gaps.length).toBeGreaterThanOrEqual(4);
    for (const { b } of gaps) {
      expect(b.gapIds?.length ?? 0).toBeGreaterThan(0);
      expect(b.after[0]?.text.ko ?? '').not.toBe('');
    }
    expect(gaps.some((g) => g.b.gapIds?.includes('gap-event-not-entered'))).toBe(true);
    expect(gaps.some((g) => g.b.gapIds?.includes('gap-succ-daewoo-machinery'))).toBe(true);
  });

  it('기본 선택은 GAP이 아닌 첫 가지다', () => {
    for (const y of TM_YEARS) {
      const i = defaultBranchIndex(y as TmYear);
      expect(frameFor(y as TmYear).branches[i]?.kind).not.toBe('gap');
    }
  });

  it('한 시점 안에서 키는 유일하고, 같은 키는 같은 회사를 가리킨다', () => {
    const seen = new Map<string, string | undefined>();
    for (const frame of TM_FRAMES) {
      const keys = frame.branches.map((b) => b.key);
      expect(new Set(keys).size, `${frame.year} duplicate key`).toBe(keys.length);
      for (const b of frame.branches) {
        if (!seen.has(b.key)) seen.set(b.key, b.affiliateId);
        else expect(seen.get(b.key), `${frame.year} ${b.key} points at another company`).toBe(b.affiliateId);
      }
    }
  });
});
