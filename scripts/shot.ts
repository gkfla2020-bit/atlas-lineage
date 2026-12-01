/**
 * 시안 캡처: main(Before)과 현재 작업(After)을 같은 조건으로 찍어 docs/design 에 저장한다.
 * 서버 기동·종료, main 체크아웃(임시 worktree)을 스스로 처리한다. 사람은 명령 한 줄만 친다.
 *
 *   npm run shot -- <주제> <버전> [--path /] [--click 텍스트]... [--wait 1500] [--no-before]
 *
 * 예) npm run shot -- hero v2
 *     npm run shot -- hero v2 --path / --click "TO 2026"
 *
 * 저장: docs/design/<주제>/<버전>/{before,after}/<화면>-{desktop,mobile}.png
 */
import { chromium, type Page } from 'playwright';
import { spawn, execFileSync, type ChildProcess } from 'node:child_process';
import { mkdirSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { assertPublicServer, publicEnv } from './lib/private-guard.mjs';

const root = resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2);

function opt(name: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) if (argv[i] === `--${name}` && argv[i + 1]) out.push(argv[++i]!);
  return out;
}
const [topic, ver] = argv.slice(0, 2).filter((a) => !a.startsWith('--'));
if (!topic || !ver) {
  console.error('사용법: npm run shot -- <주제> <버전> [--path /] [--click 텍스트] [--wait 1500] [--no-before]');
  process.exit(1);
}
const paths = opt('path').length ? opt('path') : ['/'];
const clicks = opt('click');
const wait = Number(opt('wait')[0] ?? 1500);
const withBefore = !argv.includes('--no-before');

// The phone capture is a touch device too, so touch-only copy ("Tap to connect") shows as it does on a phone.
const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
};
const children: ChildProcess[] = [];

async function up(url: string): Promise<boolean> {
  try { return (await fetch(url)).ok; } catch { return false; }
}

/** 해당 포트에서 듣고 있는 프로세스의 작업 폴더. 없으면 null. */
function listenerCwd(port: number): string | null {
  try {
    const pid = execFileSync('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8' }).split('\n')[0];
    if (!pid) return null;
    const out = execFileSync('lsof', ['-a', '-p', pid, '-d', 'cwd', '-Fn'], { encoding: 'utf8' });
    return out.split('\n').find((l) => l.startsWith('n'))?.slice(1) ?? null;
  } catch {
    return null;
  }
}

/**
 * 개발 서버를 띄운다. 같은 폴더의 서버가 이미 떠 있으면 재사용하고,
 * 다른 폴더의 서버가 그 포트를 쓰고 있으면(다른 체크아웃) 다음 포트로 넘어간다.
 */
async function startDev(cwd: string, basePort: number): Promise<string> {
  // Next 16 은 한 폴더에 개발 서버 하나만 허용한다. 이미 떠 있으면(포트 무관) lock 에 적힌 주소를 쓴다.
  const lock = join(cwd, 'frontend', '.next', 'dev', 'lock');
  if (existsSync(lock)) {
    try {
      const { appUrl } = JSON.parse(readFileSync(lock, 'utf8')) as { appUrl?: string };
      if (appUrl && (await up(appUrl))) return appUrl;
    } catch { /* 깨진 lock 은 무시하고 새로 띄운다 */ }
  }
  for (let port = basePort; port < basePort + 10; port++) {
    const url = `http://127.0.0.1:${port}`;
    if (await up(url)) {
      if (listenerCwd(port) === cwd) return url;
      continue;
    }
    const p = spawn('npx', ['next', 'dev', 'frontend', '-H', '127.0.0.1', '-p', String(port)], { cwd, stdio: 'ignore', detached: true, env: publicEnv() });
    children.push(p);
    for (let i = 0; i < 120; i++) {
      if (await up(url)) return url;
      await new Promise((r) => setTimeout(r, 500));
    }
    throw new Error(`개발 서버가 60초 안에 뜨지 않음: ${cwd}`);
  }
  throw new Error('쓸 수 있는 포트를 찾지 못함');
}

async function capture(base: string, outDir: string): Promise<string[]> {
  // A reused server may have been started with ATLAS_PRIVATE_DIR: never capture private data.
  await assertPublicServer(base);
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const files: string[] = [];
  try {
    for (const [vp, device] of Object.entries(VIEWPORTS)) {
      const page: Page = await (await browser.newContext(device)).newPage();
      for (const path of paths) {
        await page.goto(base + path, { waitUntil: 'networkidle' });
        // 접속 애니메이션 도중에 찍히지 않게 SKIP 을 먼저 누른다(없으면 무시).
        await page.getByRole('button', { name: /skip/i }).first().click({ timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(wait);
        for (const text of clicks) {
          await page.getByText(text, { exact: false }).first().click();
          await page.waitForTimeout(wait);
        }
        const name = (path === '/' ? 'home' : path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')) + `-${vp}.png`;
        await page.screenshot({ path: join(outDir, name), fullPage: false });
        files.push(name);
      }
    }
  } finally {
    await browser.close();
  }
  return files;
}

const outRoot = join(root, 'docs', 'design', topic, ver);
const beforeTree = join(tmpdir(), `atlas-shot-before-${process.pid}`);
let worktreeMade = false;

try {
  if (withBefore) {
    execFileSync('git', ['fetch', '-q', 'origin', 'main'], { cwd: root });
    execFileSync('git', ['worktree', 'add', '-q', '--detach', beforeTree, 'origin/main'], { cwd: root });
    worktreeMade = true;
    // Turbopack 은 저장소 밖 symlink 를 거부하므로 캐시를 쓰는 설치로 대체한다(약 10초).
    execFileSync('npm', ['ci', '--prefer-offline', '--no-audit', '--no-fund'], { cwd: beforeTree, stdio: 'ignore' });
  }
  const afterUrl = await startDev(root, 3998);
  const beforeUrl = withBefore ? await startDev(beforeTree, 4998) : null;

  if (beforeUrl) console.log('before:', (await capture(beforeUrl, join(outRoot, 'before'))).length, '장');
  console.log('after: ', (await capture(afterUrl, join(outRoot, 'after'))).length, '장');
  console.log('저장:', outRoot);
} finally {
  for (const c of children) {
    try { process.kill(-c.pid!, 'SIGTERM'); } catch { /* 이미 종료 */ } // 프로세스 그룹째 종료
  }
  if (worktreeMade) {
    try { execFileSync('git', ['worktree', 'remove', '--force', beforeTree], { cwd: root }); } catch { /* 무시 */ }
    if (existsSync(beforeTree)) rmSync(beforeTree, { recursive: true, force: true });
  }
}
