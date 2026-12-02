import { describe, expect, it } from 'vitest';
import { ask } from '@/lib/archivist/compose';

// A question that names a group (not one of the archive's companies) is still refused, but the
// refusal points to the companies the successor records connect to that group.
describe('ASK: group names point to recorded companies', () => {
  it('Korean group name → the company recorded under it', () => {
    const a = ask('한화', 'ko');
    expect(a.matched).toBe(false);
    expect(a.sentences).toEqual([]);
    expect(a.text).toBe('아카이브에 기록되지 않은 정보입니다.');
    expect(a.notes?.join(' ')).toContain('한화오션 (옛 대우조선해양)');
  });

  it('English group name → the same company', () => {
    const a = ask('Hanwha', 'en');
    expect(a.matched).toBe(false);
    expect(a.notes?.join(' ')).toContain('Hanwha Ocean (formerly Daewoo Shipbuilding & Marine Engineering)');
  });

  it('a name that did not change is shown once', () => {
    const a = ask('중흥그룹', 'ko');
    const note = a.notes?.join(' ') ?? '';
    expect(note).toContain('대우건설');
    expect(note).not.toContain('옛 대우건설');
  });

  it('short Latin group names match whole words only', () => {
    expect(ask('KG', 'en').notes?.join(' ')).toContain('KG Mobility');
    expect(ask('background', 'en').notes?.join(' ')).not.toContain('KG Mobility');
  });

  it('the Daewoo Group itself → a few of its companies', () => {
    const a = ask('대우', 'ko');
    expect(a.matched).toBe(false);
    const note = a.notes?.join(' ') ?? '';
    expect(note).toContain('계열사 18곳');
    expect(note).toContain('대우인터내셔널');
  });

  it('an unrelated word keeps the plain refusal', () => {
    const a = ask('날씨', 'ko');
    expect(a.matched).toBe(false);
    expect(a.notes).toEqual(['아카이브의 계열사 18곳 중 하나의 이름이나 연도를 넣어 주세요.']);
  });

  it('a company name still answers with citations', () => {
    const a = ask('한화오션', 'ko');
    expect(a.matched).toBe(true);
    expect(a.sentences.length).toBeGreaterThan(0);
  });
});
