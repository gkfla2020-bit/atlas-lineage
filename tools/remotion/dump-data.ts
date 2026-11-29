/**
 * 인포그래픽에 쓰는 모든 수치와 문구를 아카이브와 저장소 파일에서 뽑는다(손으로 쓴 숫자 없음).
 * 실행: npx tsx tools/remotion/dump-data.ts  →  tools/remotion/src/data/demo.json
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PublicRepo } from '@/lib/archive/repo';
import { affiliateSteps, summarizeAffiliate } from '@/lib/archive/summary';
import { bylineLabel, eventById, L, publisherLabel } from '@/lib/archive/load';
import { usCorpus } from '@/lib/archive/global';
import { buildBranches, countStates } from '@/lib/story/model';
import { TerminalSession } from '@/lib/terminal/session';

const root = process.cwd();
const strip = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

// 1) 신호 지도: 18개 갈래
const branches = buildBranches('en', PublicRepo, 40).map((b) => ({ from: b.from, to: b.to, state: b.state, asOf: b.asOf }));
const counts = countStates(buildBranches('en', PublicRepo));

// 2) 한 계열사의 근거 사슬(대우조선해양 → 한화오션)
const company = PublicRepo.findCompany('daewoo-shipbuilding').match!;
const aff = company.affiliate!;
const sum = summarizeAffiliate(aff, [], 0);
const steps = affiliateSteps(aff).map((s) => {
  const ev = eventById.get(s.tr.eventId)!;
  const src = ev.sourceArticle;
  return {
    date: String(s.tr.date),
    title: L(ev.title, 'en'),
    ownerChange: s.ownerChange,
    source: `${publisherLabel(src, 'en')} ${src.publishedAt}`,
    reporter: bylineLabel(src, 'en'),
    articleTitle: src.title,
    excerpt: src.excerpt ?? '',
  };
});
const last = steps[steps.length - 1]!;
const chain = {
  name: company.name_en ?? '',
  steps,
  today: sum.now.name ? L(sum.now.name, 'en') : '',
  asOf: sum.now.asOf,
  ownerChanges: sum.ownerChanges,
  sources: sum.evidenceDocs.length,
  originalCard: { publisher: last.source, reporter: last.reporter, headline: last.articleTitle, excerpt: last.excerpt, chars: Array.from(last.excerpt).length },
};

// 3) 원문 대조: SEC 8-K와 서울경제 기사
const kr = eventById.get('evt-1999-08-26-workout')!;
const krSrc = kr.sourceArticle;
const usDoc = usCorpus.sources.find((s) => s.doc_id === 'sec-1024401-000102440101500046')!;
const usEvent = usCorpus.companies.flatMap((c) => c.events).find((e) => e.id === 'us-enron-2001-ch11')!;
const compare = {
  us: { event: `${usEvent.date} · ${usEvent.title.en ?? usEvent.title.ko}`, company: usDoc.publisher, form: usDoc.form, filed: usDoc.filed, quote: usDoc.quote ?? '', chars: Array.from(usDoc.quote ?? '').length },
  kr: { event: `${kr.date} · ${L(kr.title, 'en')}`, headline: krSrc.title, published: krSrc.publishedAt, reporter: bylineLabel(krSrc, 'en'), quote: krSrc.excerpt ?? '', chars: Array.from(krSrc.excerpt ?? '').length },
};

// 4) 정직한 거절: 실제 터미널 엔진의 출력
const s = new TerminalSession({ repo: PublicRepo, lang: 'en', now: () => 1_795_000_000_000 });
s.prompt();
const refusal = strip(s.run('TRACE 9999').text).split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim() !== '').slice(0, 8);

// 5) Kiro: 저장소 파일에서 센다
const count = (dir: string, test: (n: string) => boolean) => readdirSync(join(root, dir)).filter(test).length;
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const mcp = JSON.parse(readFileSync(join(root, '.kiro/settings/mcp.json'), 'utf8')) as { mcpServers: Record<string, { autoApprove?: string[] }> };
const kiro = {
  specs: readdirSync(join(root, '.kiro/specs')).filter((n) => statSync(join(root, '.kiro/specs', n)).isDirectory()).length,
  steering: count('.kiro/steering', (n) => n.endsWith('.md')),
  hooks: count('.kiro/hooks', (n) => n.endsWith('.json')),
  mcpServers: Object.keys(mcp.mcpServers).length,
  mcpTools: Object.values(mcp.mcpServers).reduce((a, v) => a + (v.autoApprove?.length ?? 0), 0),
  propertyTestFiles: walk(join(root, 'tests')).filter((f) => f.endsWith('.ts') && readFileSync(f, 'utf8').includes('fast-check')).length,
};

// 0) 첫 장면의 수치: 사건 제목에서 읽는다
const peak = eventById.get('evt-1998-peak')!;
const opening = {
  affiliates: Number(/(\d+) affiliates/.exec(L(peak.title, 'en'))?.[1] ?? 0),
  rankText: /second-largest/i.test(L(peak.title, 'en')) ? 'second-largest' : '',
  workout: Number(/place (\d+)/.exec(L(kr.title, 'en'))?.[1] ?? 0),
  workoutDate: kr.date,
};

const out = { opening, generated: 'tools/remotion/dump-data.ts', branches, counts, chain, compare, refusal, kiro };
mkdirSync(join(root, 'tools/remotion/src/data'), { recursive: true });
writeFileSync(join(root, 'tools/remotion/src/data/demo.json'), JSON.stringify(out, null, 2));
console.log('counts', counts, '| kiro', kiro, '| steps', steps.length, '| refusal lines', refusal.length);
