/**
 * Capture guard: screenshots, storyboards and the demo video must show public data only.
 *
 * A dev server started with ATLAS_PRIVATE_DIR serves the private research archive at
 * /api/private-archive, and the screens then mix it in. A capture taken from such a server
 * can end up in docs/design/ or in the public video. So the capture tools
 *   1. start their own dev server without the private variables (`publicEnv`), and
 *   2. refuse to capture from any server that answers /api/private-archive with JSON
 *      (`assertPublicServer`), which covers a dev server that was already running.
 * There is no override: an internal review with private data is done by hand, never by these tools.
 */

/** Variables that point the app or the checks at private research material. */
export const PRIVATE_VARS = ['ATLAS_PRIVATE_DIR', 'ATLAS_RESEARCH_DIR'];

/** A copy of `env` without the private variables, for a dev server a capture tool starts. */
export function publicEnv(env = process.env) {
  const out = { ...env };
  for (const name of PRIVATE_VARS) delete out[name];
  return out;
}

/** True when the server at `base` hands out the private archive (JSON with status 200). */
export async function servesPrivate(base) {
  try {
    const res = await fetch(new URL('/api/private-archive', base), { cache: 'no-store' });
    return res.ok && (res.headers.get('content-type') ?? '').includes('json');
  } catch {
    return false;
  }
}

/** Throws before any capture when the server at `base` serves private data. */
export async function assertPublicServer(base) {
  if (await servesPrivate(base)) {
    throw new Error(
      `Capture refused: ${base} serves the private research archive (/api/private-archive). ` +
        'Stop that server and start it again without ATLAS_PRIVATE_DIR, or let the tool start its own server.',
    );
  }
}
