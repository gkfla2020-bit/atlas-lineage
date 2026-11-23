import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { run } from './helpers';
import { QUOTE_200 } from '../fixtures/private-archive.fixture';

const FIELDS = ['문서명', '발행', '발행일', 'URL', '열람일', '원문 해시', '상태', '인용', '발췌'];

describe('SOURCE', () => {
  it('Seoul Economic Daily article: every panel field present', () => {
    const r = run('SOURCE sed-10099961');
    for (const f of FIELDS) expect(r.result.text).toContain(f);
    expect(r.result.text).toContain('수집 승인 대기');
    expect(r.result.text).toContain('2026-11-20 (근거: 출처 대장)');
    expect(r.screen).toMatchSnapshot();
  });

  it('exactly 200-character excerpt is shown with its sha256', () => {
    expect([...QUOTE_200].length).toBe(200);
    const r = run('SOURCE FIX-SRC-0002');
    const h = createHash('sha256').update(QUOTE_200.normalize('NFC')).digest('hex');
    expect(r.result.text.replace(/\s+/g, '')).toContain(QUOTE_200.replace(/\s+/g, ''));
    expect(r.result.text).toContain(h);
    expect(r.screen).toMatchSnapshot();
  });

  it('source without excerpt says 발췌 없음; over-200 says why', () => {
    expect(run('SOURCE FIX-SRC-0001').result.text).toMatch(/발췌\s+발췌 없음/);
    expect(run('SOURCE FIX-SRC-0003').result.text).toContain('200자 초과로 넣지 않음');
  });

  it('source that could not be opened is 미확인 with the reason', () => {
    const r = run('SOURCE FIX-SRC-0004');
    expect(r.result.text).toContain('미확인 (열지 못함: 차단·도구 제한)');
    expect(r.screen).toMatchSnapshot();
  });

  it('unknown ID: 미수록 + similar IDs', () => {
    const r = run('SOURCE sed-1009996');
    expect(r.result.text).toContain('미수록 :: 문서 ID sed-1009996');
    expect(r.result.text).toContain('sed-10099961');
    expect(r.screen).toMatchSnapshot();
  });

  it('ID lookup ignores case and surrounding spaces', () => {
    expect(run('SOURCE   SED-10099961  ').result.text).toBe(run('SOURCE sed-10099961').result.text);
    expect(run('source fix-src-0002').result.text).toContain('FIX-SRC-0002');
  });
});
