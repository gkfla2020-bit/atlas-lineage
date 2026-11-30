import { describe, expect, it } from 'vitest';
import { TerminalSession } from '@/lib/terminal/session';
import { PublicRepo } from '@/lib/archive/repo';
import { displayWidth } from '@/lib/text/width';
import { stripAnsi } from '@/lib/terminal/ansi';
const session = (lang: 'en' | 'ko' = 'en') => { const s = new TerminalSession({ repo: PublicRepo, lang, now: () => 1_795_000_000_000 }); s.prompt(); return s; };
// 2026-11-30: 첫 화면 'Trace Daewoo' = 터미널의 PATH. 단계 번호 = 출처 글을 터미널에, 기사 번호 = 사이트 열기.
describe('PATH, NEWS and OPEN in the terminal', () => {
  it('PATH shows the trading-arm path with numbered steps; a step number prints the source text in the terminal', () => {
    const s = session();
    const r: any = s.run('PATH Daewoo International');
    expect(r.text).toContain('Trading arm spun off in 2000 → POSCO International');
    for (const l of stripAnsi(r.text).split('\n')) expect(displayWidth(l)).toBeLessThanOrEqual(79);
    const step: any = s.run('3');
    expect(step.text).toContain('포스코는 지분 67.96% 인수를 통해 대우인터내셔널을 계열사로 추가한다고');
    expect(step.effects.some((e: { type: string }) => e.type === 'microfilm')).toBe(false);
  });
  it('a wire story step shows our own sentence, never the wire text', () => {
    const s = session();
    s.run('PATH Daewoo International');
    expect((s.run('1') as any).text).toContain('Archive summary (our sentence, not article text)');
  });
  it('OPEN opens only checked addresses', () => {
    const s = session();
    expect((s.run('OPEN sed-10827577') as any).effects).toContainEqual({ type: 'open', url: 'https://www.sedaily.com/article/10827577' });
    expect((s.run('OPEN https://example.com/fake') as any).effects.some((e: { type: string }) => e.type === 'open')).toBe(false);
  });
  it('NEWS numbers print the en.sedaily.com article in the terminal (no web link)', () => {
    const s = session('ko');
    s.run('NEWS 포스코인터내셔널');
    const r: any = s.run('1');
    expect(r.effects.some((e: { type: string }) => e.type === 'open')).toBe(false);
    const ft = r.effects.find((e: { type: string }) => e.type === 'fulltext');
    expect(ft?.sourceId).toMatch(/^en-[a-z]+-\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/);
    expect(ft?.withTitle).toBe(true);
  });
  it('TEXT accepts only addresses in the sitemap index', () => {
    const s = session();
    expect((s.run('TEXT https://example.com/fake') as any).effects).toEqual([]);
  });
  it('TEXT on an article the archive cites reads the full text saved under its source id (#100)', () => {
    const s = session();
    // 현대카드의 최근 영문 기사 1번은 아카이브 출처 en-2026-11-18-hyundai-card와 같은 주소다.
    const news: any = s.run('NEWS 현대카드');
    expect(news.text).toContain('JPMorgan, Hyundai Card Test AI Agents');
    const r: any = s.run('1');
    expect(r.effects).toContainEqual({ type: 'fulltext', sourceId: 'en-2026-11-18-hyundai-card', withTitle: true });
  });
  it('a Seoul Economic Daily step asks for its full text; a wire step and FULL on a wire story do not', () => {
    const s = session();
    s.run('PATH Daewoo International');
    expect((s.run('3') as any).effects).toContainEqual({ type: 'fulltext', sourceId: 'sed-10827577' });
    // 1단계의 대표 출처는 연합 전재 → 같은 단계의 서울경제 기사 전문을 제목과 함께(2026-11-30)
    s.run('PATH Daewoo International');
    expect((s.run('1') as any).effects).toContainEqual({ type: 'fulltext', sourceId: 'sed-10148886', withTitle: true });
    expect((s.run('FULL sed-10162736') as any).effects.some((e: { type: string }) => e.type === 'fulltext')).toBe(false);
    expect((s.run('FULL sed-10827577') as any).effects).toContainEqual({ type: 'fulltext', sourceId: 'sed-10827577' });
  });
});
