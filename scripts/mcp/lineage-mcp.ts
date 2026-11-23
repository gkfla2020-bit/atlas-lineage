/**
 * ATLAS Lineage MCP 서버(stdio). Kiro가 개발 중에 아카이브를 직접 조회·검증할 때 쓴다(.kiro/settings/mcp.json).
 *
 * 도구는 모두 읽기 전용이다. 공개 데이터(대우 daewoo.json)와 미국 SEC 코퍼스만 다룬다.
 * 비공개 리서치는 외부 공개 금지라 MCP 응답(에이전트 문맥)에 넣지 않는다.
 *
 *   node --import tsx scripts/mcp/lineage-mcp.ts
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { PublicRepo } from '@/lib/archive/repo';
import { stripAnsi } from '@/lib/terminal/ansi';
import { runCommand } from '@/lib/terminal/engine';
import { companySummary } from '@/lib/terminal/commands';
import { FATE_LABEL } from '@/lib/archive/summary';
import { validateGlobal, validatePublic } from '../validate-data';
import { checkRepo } from '../check-i18n';

const repo = PublicRepo;
const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] });
const json = (v: unknown) => text(JSON.stringify(v, null, 2));
const run = (cmd: string, lang: 'en' | 'ko') => runCommand(cmd, { lang, cols: 80, repo }).lines.map(stripAnsi).join('\n');

export function createLineageMcp(root = process.cwd()): McpServer {
  const server = new McpServer({ name: 'lineage-archive', version: '0.2.0' });

  server.registerTool(
    'validate_lineage',
    {
      title: 'Validate archive data',
      description: 'Runs the data validator on data/groups/daewoo.json and data/global/us-corpus.json: sources on every event, quotes at most 200 chars with matching sha256, FY1998 baseline and Chapter 11 evidence for the US cohort. Returns counts and issues.',
      inputSchema: {},
    },
    async () => {
      const g = JSON.parse(readFileSync(resolve(root, 'data/groups/daewoo.json'), 'utf8'));
      const u = JSON.parse(readFileSync(resolve(root, 'data/global/us-corpus.json'), 'utf8'));
      const pub = validatePublic(g);
      const us = validateGlobal(u);
      return json({ public: { ...pub.stats, issues: pub.issues }, us: { ...us.stats, issues: us.issues } });
    },
  );

  server.registerTool(
    'search_archive',
    {
      title: 'Search companies and sources',
      description: 'Finds companies (Korean or English name, alias, ticker, SEC CIK) and source documents (ID or title) in the public archive and the US corpus.',
      inputSchema: { q: z.string().min(1).describe('name, ticker, CIK, document ID or words from a title') },
    },
    async ({ q }) => {
      const f = repo.findCompany(q);
      const companies = (f.match ? [f.match] : f.candidates.length ? f.candidates : repo.similarCompanies(q)).map((c) => ({
        key: c.key,
        country: c.country,
        name: c.name_ko,
        name_en: c.name_en,
        fate: FATE_LABEL[companySummary(c, repo).fate].en,
      }));
      const ql = q.toLowerCase();
      const sources = repo
        .allSources()
        .filter((s) => s.doc_id.toLowerCase().includes(ql) || s.title.toLowerCase().includes(ql))
        .slice(0, 20)
        .map((s) => ({ doc_id: s.doc_id, title: s.title, publisher: s.publisher, published_at: s.published_at, url: s.url }));
      return json({ companies, sources });
    },
  );

  server.registerTool(
    'trace_affiliate',
    {
      title: 'Lineage of one company',
      description: 'Returns the summary (owner changes, years, fate of the 1998 entity, sources, entity/business event counts) and the terminal LINEAGE tree for one company.',
      inputSchema: { company: z.string().min(1), lang: z.enum(['en', 'ko']).default('en') },
    },
    async ({ company, lang }) => {
      const c = repo.findCompany(company).match;
      if (!c) return text(run(`LINEAGE ${company}`, lang));
      const s = companySummary(c, repo);
      return text(`${JSON.stringify({ key: c.key, country: c.country, ownerChanges: s.ownerChanges, years: s.years, fate: s.fate, sources: s.evidenceDocs.length, layers: s.layers })}\n\n${run(`LINEAGE ${company}`, lang)}`);
    },
  );

  server.registerTool(
    'list_gaps',
    {
      title: 'List evidence gaps',
      description: 'Lists every claim the archive has not been able to source (Korean public gaps and US corpus gaps). These are left blank on screen, never guessed.',
      inputSchema: {},
    },
    async () =>
      json({
        korea: repo.group.gaps.map((g) => ({ id: g.id, type: g.claimType, subject: g.subject.en, why: g.why.en })),
        us: repo.corpus.companies.flatMap((c) => c.gaps.map((gap) => ({ company: c.name, gap }))),
      }),
  );

  server.registerTool(
    'check_i18n',
    {
      title: 'Check en/ko parity',
      description: 'Checks that every localized field in data/groups has both English and Korean text.',
      inputSchema: {},
    },
    async () => json(checkRepo(root)),
  );

  server.registerTool(
    'run_terminal_command',
    {
      title: 'Run a 1998 terminal command',
      description: 'Runs one read-only terminal command (HELP, TRACE 37, WHOIS, LINEAGE, SOURCE, GO US, ...) against public data and returns the 80-column text. Effects such as TO 2026 are reported, not executed.',
      inputSchema: { command: z.string().min(1).max(500), lang: z.enum(['en', 'ko']).default('en') },
    },
    async ({ command, lang }) => {
      const out = runCommand(command, { lang, cols: 80, repo });
      const fx = out.effects.length ? `\n\n[effects] ${JSON.stringify(out.effects)}` : '';
      return text(out.lines.map(stripAnsi).join('\n') + fx);
    },
  );

  return server;
}

if (process.argv[1] && /lineage-mcp/.test(process.argv[1])) {
  const server = createLineageMcp();
  await server.connect(new StdioServerTransport());
}
