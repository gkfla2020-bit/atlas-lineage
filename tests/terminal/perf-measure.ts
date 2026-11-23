import type { ArchiveRepo } from '@/lib/archive/repo';
import { TerminalSession } from '@/lib/terminal/session';

export const PERF_COMMANDS = [
  'HELP',
  'TRACE 37',
  'TRACE 41',
  'TRACE 9999',
  'WHOIS 대우조선해양',
  'WHOIS 없는회사',
  'LINEAGE 대우중공업',
  'LINEAGE #99',
  'SOURCE sed-10099961',
  'SOURCE no-such-id',
  'TO 2026',
  'GO MAIN',
  'GO US',
  'WHOIS AAPL',
  'LINEAGE Lehman',
  'SOURCE sec-1024401-000102440101500046',
];

export function measure(repo: ArchiveRepo, commands = PERF_COMMANDS, runs = 100) {
  const rows: { cmd: string; max: number; p95: number; median: number }[] = [];
  for (const cmd of commands) {
    const s = new TerminalSession({ repo, lang: 'ko', now: () => 0 });
    const ms: number[] = [];
    for (let i = 0; i < runs; i++) ms.push(s.run(cmd).ms);
    ms.sort((a, b) => a - b);
    const q = (p: number) => ms[Math.min(ms.length - 1, Math.floor(p * ms.length))]!;
    rows.push({ cmd, max: +ms[ms.length - 1]!.toFixed(3), p95: +q(0.95).toFixed(3), median: +q(0.5).toFixed(3) });
  }
  return rows;
}

