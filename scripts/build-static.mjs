/**
 * Static build for S3 + CloudFront: `npm run build:static` -> site/ (HTML, JS, CSS, data; no server).
 * The only server route (frontend/app/api/private-archive, local development only) is moved aside during the build and put back afterwards.
 * Then the output is scanned: no private-research material may be in site/.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, renameSync, readdirSync, readFileSync, statSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const api = join(root, 'frontend', 'app', 'api');
const aside = join(root, '.api-aside');
const outDir = join(root, 'site');
let moved = false;
let code = 1;
try {
  if (existsSync(api)) { renameSync(api, aside); moved = true; }
  rmSync(outDir, { recursive: true, force: true });
  const r = spawnSync('npx', ['next', 'build', 'frontend'], { cwd: root, stdio: 'inherit', env: { ...process.env, STATIC_EXPORT: '1', NODE_ENV: 'production' } });
  code = r.status ?? 1;
} finally {
  if (moved) renameSync(aside, api);
}
if (code !== 0) process.exit(code);

if (!existsSync(join(outDir, 'index.html'))) { console.error('FAIL: site/index.html is missing'); process.exit(1); }
// Scan the output for private-research markers (the same idea as scripts/check-no-private.mjs, but over the build output).
const MARKERS = [/ATLAS_PRIVATE_DIR/, /private-archive\.fixture/, /\/api\/private-archive.*loadPrivateArchive/];
let files = 0, bytes = 0;
const bad = [];
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    const s = statSync(p);
    if (s.isDirectory()) { walk(p); continue; }
    files++; bytes += s.size;
    if (/\.(html|js|css|json|txt|map)$/.test(n)) {
      const text = readFileSync(p, 'utf8');
      if (MARKERS.some((m) => m.test(text))) bad.push(p.replace(root + '/', ''));
    }
  }
};
walk(outDir);
if (bad.length) { console.error('FAIL: private markers in the build output (site/):\n' + bad.join('\n')); process.exit(1); }
console.log(`OK: site/ has ${files} files, ${(bytes / 1e6).toFixed(1)} MB, no private markers.`);
