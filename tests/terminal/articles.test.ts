import { describe, expect, it } from 'vitest';
import { TerminalSession } from '@/lib/terminal/session';
import { PublicRepo } from '@/lib/archive/repo';
import { chronicleFor } from '@/lib/archive/chronicle';
import { daewoo } from '@/lib/archive/load';
import { displayWidth } from '@/lib/text/width';
import { stripAnsi } from '@/lib/terminal/ansi';
const session = (lang: 'en' | 'ko' = 'ko') => { const s = new TerminalSession({ repo: PublicRepo, lang, now: () => 1_795_000_000_000 }); s.prompt(); return s; };
// 2026-11-30: 서울경제 기사로 읽는 연대기. 사건 순서, 기사마다 한 번, 번호 = 전문(서울경제) 또는 우리 문장(연합).
describe('ARTICLES: the chronicle in Seoul Economic Daily articles', () => {
  it('every Daewoo company has a chronicle, in event order, each source once', () => {
    for (const a of daewoo.affiliates) {
      const c = chronicleFor(a.id, 'en')!;
      expect(c.entries.length).toBeGreaterThan(0);
      expect(new Set(c.entries.map((e) => e.sourceId)).size).toBe(c.entries.length);
      const dated = c.entries.filter((e) => e.kind !== 'status').map((e) => e.eventDate.slice(0, 4));
      expect([...dated].sort()).toEqual(dated);
    }
    const g = chronicleFor(null, 'en')!;
    expect(g.entries.length).toBe(new Set(daewoo.events.flatMap((e) => [e.sourceArticle, ...e.additionalSources].map((s) => s.id))).size);
  });
  it('wire stories are never full text', () => {
    for (const e of chronicleFor(null, 'en')!.entries) if (e.wire) expect(e.fullText).toBe(false);
  });
  it('a number prints the article: FULL for Seoul Economic Daily, our sentence for a wire story', () => {
    const s = session();
    const r: any = s.run('ARTICLES 대우인터내셔널');
    expect(r.text).toContain('무역 부문 2000년 분할 → 포스코인터내셔널');
    for (const l of stripAnsi(r.text).split('\n')) expect(displayWidth(l)).toBeLessThanOrEqual(79);
    expect((s.run('6') as any).effects).toContainEqual({ type: 'fulltext', sourceId: 'sed-10827577' });
    s.run('ARTICLES 대우인터내셔널');
    expect((s.run('1') as any).text).toContain('아카이브 요약');
  });
  it('the whole group and a U.S. case work; WHOIS offers the articles', () => {
    const s = session('en');
    expect((s.run('ARTICLES DAEWOO') as any).text).toContain('in Seoul Economic Daily articles');
    s.run('Q');
    expect((s.run('ARTICLES Apple') as any).text).toContain('SEC filings');
    expect((s.run('WHOIS 대우조선해양') as any).text).toMatch(/\d\.\s+articles/);
    expect((s.run('GO ARTICLES') as any).text).toContain('in Seoul Economic Daily articles');
  });
});
