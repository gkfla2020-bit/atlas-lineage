import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { readFileSync } from 'node:fs';
import { PRIVATE_VARS, assertPublicServer, publicEnv, servesPrivate } from '@/scripts/lib/private-guard.mjs';

/** Stand-in servers: one answers like a dev server with ATLAS_PRIVATE_DIR, the others like public ones. */
function serve(status: number, type: string): Promise<{ server: Server; base: string }> {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      if (req.url === '/api/private-archive') { res.writeHead(status, { 'content-type': type }); res.end(status === 200 ? '{"rows":[]}' : 'x'); }
      else { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<html></html>'); }
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}` }));
  });
}

describe('capture guard', () => {
  let privateDev: { server: Server; base: string };
  let publicDev: { server: Server; base: string };
  let lambda: { server: Server; base: string };
  let staticHost: { server: Server; base: string };
  beforeAll(async () => {
    privateDev = await serve(200, 'application/json');
    publicDev = await serve(404, 'text/plain');
    lambda = await serve(405, 'application/json'); // the live /api/* answers GET with 405
    staticHost = await serve(200, 'text/html'); // a static host may answer unknown paths with index.html
  });
  afterAll(() => { for (const s of [privateDev, publicDev, lambda, staticHost]) s.server.close(); });

  it('refuses a server that hands out the private archive', async () => {
    expect(await servesPrivate(privateDev.base)).toBe(true);
    await expect(assertPublicServer(privateDev.base)).rejects.toThrow(/Capture refused/);
  });

  it('lets public servers through: 404, the live 405, and an HTML fallback', async () => {
    for (const s of [publicDev, lambda, staticHost]) await expect(assertPublicServer(s.base)).resolves.toBeUndefined();
  });

  it('does not block when the server is down (the tool fails on its own later)', async () => {
    await expect(servesPrivate('http://127.0.0.1:9')).resolves.toBe(false);
  });

  it('starts its own dev server without the private variables, leaving the caller env untouched', () => {
    const env = { PATH: '/bin', ATLAS_PRIVATE_DIR: '/x', ATLAS_RESEARCH_DIR: '/y' };
    const out = publicEnv(env);
    for (const name of PRIVATE_VARS) expect(out).not.toHaveProperty(name);
    expect(out.PATH).toBe('/bin');
    expect(env.ATLAS_PRIVATE_DIR).toBe('/x');
  });

  it('every capture tool uses the guard', () => {
    for (const file of ['scripts/shot.ts', 'scripts/storyboard.mjs', 'tools/video/build.mjs', 'tools/video/guide.mjs']) {
      const src = readFileSync(file, 'utf8');
      expect(src, file).toContain('assertPublicServer(');
      if (/spawn\('npx', \['next', 'dev'/.test(src)) expect(src, file).toContain('env: publicEnv()');
    }
  });
});
