/**
 * ATLAS Lineage BBS: 웹 화면과 같은 1998 단말기를 SSH와 telnet으로도 연다.
 *
 *   npm run bbs
 *   ssh -p 1998 guest@127.0.0.1        (비밀번호 없음)
 *   telnet 127.0.0.1 2323              (macOS: nc 127.0.0.1 2323 도 됨)
 *
 * 환경변수: BBS_HOST(기본 127.0.0.1), BBS_SSH_PORT(1998), BBS_TELNET_PORT(2323), BBS_FAST=1,
 * BBS_WEB_URL(TO 2026 안내용 주소). 데이터는 공개 아카이브만 사용한다.
 * 외부 공개(0.0.0.0 등)는 사람이 결정한다(spec 01 tasks 7.2).
 */
import { resolve } from 'node:path';
import { PublicRepo, type ArchiveRepo } from '@/lib/archive/repo';
import { startSsh } from './ssh';
import { startTelnet } from './telnet';
import { createAdmission, DEFAULT_LIMITS, type Limits } from './limits';
import type { TimerScheduler } from './connection';

export const ROOT_REFUSAL = 'BBS refuses to run as root.';

/** Windows has no process user id; in that environment the root-only check is skipped. */
export function assertNotRoot(userId: () => number | undefined = () => process.getuid?.()): void {
  if (userId() === 0) throw new Error(ROOT_REFUSAL);
}

export interface BbsOptions {
  host?: string;
  sshPort?: number;
  telnetPort?: number;
  fast?: boolean;
  webUrl?: string;
  keyDir?: string;
  repo?: ArchiveRepo;
  limits?: Limits;
  admissionNow?: () => number;
  timers?: TimerScheduler;
  userId?: () => number | undefined;
}

export async function startBbs(o: BbsOptions = {}) {
  assertNotRoot(o.userId);
  const host = o.host ?? '127.0.0.1';
  const repo = o.repo ?? PublicRepo;
  const limits = o.limits ?? DEFAULT_LIMITS;
  const base = {
    repo,
    fast: o.fast ?? false,
    webUrl: o.webUrl,
    lang: 'en' as const,
    beforeShellMs: limits.beforeShellMs,
    sessionMs: limits.sessionMs,
    idleMs: limits.idleMs,
    timers: o.timers,
  };
  const admission = createAdmission(limits, o.admissionNow);
  const ssh = await startSsh(o.sshPort ?? 1998, host, o.keyDir ?? resolve(process.cwd(), '.bbs'), base, admission);
  const telnet = await startTelnet(o.telnetPort ?? 2323, host, base, admission);
  const addr = (s: { address(): unknown }) => (s.address() as { port: number }).port;
  return {
    host,
    sshPort: addr(ssh),
    telnetPort: addr(telnet),
    sessions: () => admission.stats().active,
    close: () => Promise.all([new Promise((r) => ssh.close(() => r(null))), new Promise((r) => telnet.close(() => r(null)))]),
  };
}

if (process.argv[1] && /backend[\\/]bbs[\\/]index/.test(process.argv[1])) {
  startBbs({
    host: process.env.BBS_HOST,
    sshPort: process.env.BBS_SSH_PORT ? Number(process.env.BBS_SSH_PORT) : undefined,
    telnetPort: process.env.BBS_TELNET_PORT ? Number(process.env.BBS_TELNET_PORT) : undefined,
    fast: process.env.BBS_FAST === '1',
    webUrl: process.env.BBS_WEB_URL ?? 'http://127.0.0.1:3998/',
  })
    .then((b) => {
      console.log(`ATLAS Lineage BBS on ${b.host}`);
      console.log(`  ssh -p ${b.sshPort} guest@${b.host}`);
      console.log(`  telnet ${b.host} ${b.telnetPort}`);
      console.log('  data: public');
    })
    .catch((e) => {
      console.error(String(e?.message ?? e));
      process.exit(1);
    });
}
