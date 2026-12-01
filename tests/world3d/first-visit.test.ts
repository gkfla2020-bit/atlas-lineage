import { describe, expect, it } from 'vitest';
import { PATHS } from '@/lib/world3d/data';
import {
  FEATURED_TRACE_IDS,
  featuredTraces,
  firstVisitTrace,
  isContemporarySource,
  relationLabel,
  searchFirstVisit,
} from '@/lib/world3d/first-visit';

describe('first-visit public trace projection', () => {
  it('projects the three featured current companies from archive paths', () => {
    const traces = featuredTraces('ko');
    expect(traces.map((trace) => trace.id)).toEqual([...FEATURED_TRACE_IDS]);
    expect(traces.map((trace) => trace.currentName)).toEqual(['한화오션', '포스코인터내셔널', '미래에셋증권']);
  });

  it('projects Hanwha Ocean with deterministic key events and public evidence', () => {
    const trace = firstVisitTrace('daewoo-shipbuilding', 'ko')!;
    expect(trace.currentName).toBe('한화오션');
    expect(trace.formerName).toBe('대우조선해양');
    expect(trace.stateLabel).toBe('아직 여기에');
    expect(trace.recordDate).toBe('2026-10');
    expect(trace.keyEvents.map((event) => event.eventId)).toEqual([
      'evt-1978-okpo',
      'evt-2000-06-27-heavy-split',
      'evt-2023-05-23-hanwha-ocean',
    ]);
    const current = trace.keyEvents.at(-1)!;
    expect(current.relation).toBe('인수');
    expect(current.sources[0]).toMatchObject({
      id: 'sed-13680252',
      publisher: '서울경제',
      publishedAt: '2023-05-24',
      retrospective: false,
    });
    expect(current.sources[0]!.excerpt).toContain('한화오션으로의 사명 변경');
    expect([...current.sources[0]!.excerpt!].length).toBeLessThanOrEqual(200);
  });

  it('marks an old event backed only by a later article as retrospective', () => {
    const first = firstVisitTrace('daewoo-shipbuilding', 'ko')!.events[0]!;
    expect(first.date).toBe('1978');
    expect(first.sources[0]!.retrospective).toBe(true);
  });

  it('never exposes a verbatim excerpt from another outlet', () => {
    for (const id of PATHS.map((path) => path.id)) {
      const trace = firstVisitTrace(id, 'ko')!;
      for (const source of trace.events.flatMap((event) => event.sources)) {
        if (!source.publisher.startsWith('서울경제')) expect(source.excerpt, `${id} ${source.id}`).toBeNull();
      }
    }
  });

  it('preserves partial dates and uses the recorded relation words', () => {
    const trace = firstVisitTrace('daewoo-shipbuilding', 'en')!;
    expect(trace.events.find((event) => event.eventId === 'evt-1978-okpo')!.date).toBe('1978');
    expect(relationLabel('split', 'en')).toBe('Split');
    expect(relationLabel('acquisition', 'ko')).toBe('인수');
    expect(relationLabel('acquisition-decision', 'en')).toBe('Acquisition decision');
    expect(relationLabel('sale', 'ko')).toBe('매각');
    expect(relationLabel('approval', 'ko')).toBe('승인');
    expect(relationLabel('not-mapped', 'ko')).toBe('기록');
  });

  it('searches current name, former name and current group in both languages', () => {
    expect(searchFirstVisit('한화오션', 'ko')[0]).toMatchObject({ id: 'daewoo-shipbuilding', match: 'current' });
    expect(searchFirstVisit('대우조선', 'ko')[0]).toMatchObject({ id: 'daewoo-shipbuilding', match: 'former' });
    expect(searchFirstVisit('Hanwha Group', 'en').some((result) => result.id === 'daewoo-shipbuilding' && result.match === 'group')).toBe(true);
  });

  it('returns null for a path outside the public Daewoo world', () => {
    expect(firstVisitTrace('not-a-path', 'ko')).toBeNull();
  });

  it('uses the same 365-day contemporary rule as archive citations', () => {
    expect(isContemporarySource('2023-05-23', '2023-05-24')).toBe(true);
    expect(isContemporarySource('1978', '2019-12-10')).toBe(false);
  });
});
