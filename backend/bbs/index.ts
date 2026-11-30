/**
 * ATLAS Lineage BBS: 웹 화면과 같은 1998 단말기를 SSH와 telnet으로도 연다.
 *
 *   npm run bbs
 *   ssh -p 1998 guest@127.0.0.1        (비밀번호 없음)
 *   telnet 127.0.0.1 2323              (macOS: nc 127.0.0.1 2323 도 됨)
 *
 * 환경변수: BBS_HOST(기본 127.0.0.1), BBS_SSH_PORT(1998), BBS_TELNET_PORT(2323), BBS_FAST=1,
 * BBS_WEB_URL(TO 2026 안내용 주소). 비공개 리서치는 루프백에 묶였고 ATLAS_PRIVATE_DIR이 있을 때만 붙인다.
 * 외부 공개(0.0.0.0 등)는 사람이 결정한다(spec 01 tasks 7.2).
 */
import { resolve } from 'node:path';
import { createRepo, PublicRepo, type ArchiveRepo } from '@/lib/archive/repo';
import { daewoo } from '@/lib/archive/load';
import { loadPrivateArchive } from '@/lib/archive/private-load.server';
import { startSsh } from './ssh';
import { startTelnet } from './telnet';

export const MAX_SESSIONS = 32;
const LOOPBACK = /^(127\.\d+\.\d+\.\d+|::1|localhost)$/;

export interface BbsOptions {
  host?: string;
  sshPort?: number;
  telnetPort?: number;
  fast?: boolean;
  webUrl?: string;
  keyDir?: string;
  repo?: ArchiveRepo;
}

export async function startBbs(o: BbsOptions = {}) {
  const host = o.host ?? '127.0.0.1';
  let repo = o.repo;
  let privateOn = false;
  if (!repo) {
    const priv = LOOPBACK.test(host) ? loadPrivateArchive() : null;
    repo = priv ? createRepo(daewoo, priv) : PublicRepo;
    privateOn = !!priv;
  }
  const base = { repo, fast: o.fast ?? false, webUrl: o.webUrl, lang: 'en' as const };
  const limits = { maxSessions: MAX_SESSIONS, active: new Set<unknown>() };
  const ssh = await startSsh(o.sshPort ?? 1998, host, o.keyDir ?? resolve(process.cwd(), '.bbs'), base, limits);
  const telnet = await startTelnet(o.telnetPort ?? 2323, host, base, limits);
  const addr = (s: { address(): unknown }) => (s.address() as { port: number }).port;
  return {
    host,
    privateOn,
    sshPort: addr(ssh),
    telnetPort: addr(telnet),
    sessions: () => limits.active.size,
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
      console.log(`  data: ${b.privateOn ? 'public + private research (loopback only)' : 'public'}`);
    })
    .catch((e) => {
      console.error(String(e?.message ?? e));
      process.exit(1);
    });
}
