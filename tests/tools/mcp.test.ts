import { describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createLineageMcp } from '@/scripts/mcp/lineage-mcp';

async function client() {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const server = createLineageMcp(resolve(__dirname, '../..'));
  await server.connect(a);
  const c = new Client({ name: 'test', version: '0' });
  await c.connect(b);
  return c;
}
const textOf = (r: unknown) => ((r as { content: { text: string }[] }).content[0]!.text);

describe('lineage-archive MCP server', () => {
  it('exposes the tools named in .kiro/settings/mcp.json', async () => {
    const c = await client();
    const names = (await c.listTools()).tools.map((t) => t.name).sort();
    const cfg = JSON.parse(readFileSync(resolve(__dirname, '../../.kiro/settings/mcp.json'), 'utf8'));
    for (const n of cfg.mcpServers['lineage-archive'].autoApprove) expect(names).toContain(n);
  });
  it('validate_lineage reports zero issues on the committed data', async () => {
    const c = await client();
    const r = JSON.parse(textOf(await c.callTool({ name: 'validate_lineage', arguments: {} })));
    expect(r.public.issues).toEqual([]);
    expect(r.us.issues).toEqual([]);
    expect(r.us.companies).toBe(10);
  });
  it('search_archive finds by ticker and CIK; trace_affiliate returns the summary and tree', async () => {
    const c = await client();
    const s = JSON.parse(textOf(await c.callTool({ name: 'search_archive', arguments: { q: 'KODK' } })));
    expect(s.companies[0].key).toBe('us-kodak');
    const t = textOf(await c.callTool({ name: 'trace_affiliate', arguments: { company: '대우조선해양', lang: 'ko' } }));
    expect(t).toContain('"ownerChanges":2');
    expect(t).toContain('LINEAGE :: 대우조선해양');
  });
  it('run_terminal_command returns plain 80-column text and reports effects', async () => {
    const c = await client();
    const t = textOf(await c.callTool({ name: 'run_terminal_command', arguments: { command: 'TO 2026' } }));
    expect(t).toContain('[effects]');
    expect(textOf(await c.callTool({ name: 'run_terminal_command', arguments: { command: 'GO US' } }))).toContain('KOREA vs 10 SELECTED U.S. CASE STUDIES');
  });
  it('never exposes private research', async () => {
    const c = await client();
    const t = textOf(await c.callTool({ name: 'run_terminal_command', arguments: { command: 'TRACE 37' } }));
    expect(t).toContain('Private roster not connected');
    const g = JSON.parse(textOf(await c.callTool({ name: 'list_gaps', arguments: {} })));
    expect(g.korea.length).toBeGreaterThan(0);
  });
});
