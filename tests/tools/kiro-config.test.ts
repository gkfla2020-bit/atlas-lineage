/**
 * The Kiro configuration must keep pointing at real files. After the folders were split into frontend/ and
 * backend/, hooks and steering globs went dead without any error; this test makes that visible.
 */
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '../..');
const tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { scripts: Record<string, string> };

/** Hooks whose job is to catch files that must NOT be tracked, so their matcher need not match a tracked file. */
const GUARDS_FOR_UNTRACKED = new Set(['public-file-guard.json']);

interface Hook { name: string; trigger: string; matcher?: string; action: { type: string; command?: string } }
const hookFiles = readdirSync(resolve(root, '.kiro/hooks')).filter((f) => f.endsWith('.json'));
const hooks = hookFiles.flatMap((f) => (JSON.parse(readFileSync(resolve(root, '.kiro/hooks', f), 'utf8')).hooks as Hook[]).map((h) => ({ file: f, ...h })));

/** Paths a shell command mentions: tokens that look like a repository file or folder. */
function pathsIn(command: string): string[] {
  return command.split(/\s+/).filter((t) => /^(scripts|tests|tools|lib|data|backend|frontend)\//.test(t) || /\.(ts|mjs|js)$/.test(t)).map((t) => t.replace(/[;|&]+$/, ''));
}
function targetsOf(command: string): string[] {
  const npm = command.match(/npm run (?:--silent )?([\w:-]+)/);
  if (npm) {
    const script = pkg.scripts[npm[1]!];
    return script ? [`script:${npm[1]}`, ...pathsIn(script)] : [`MISSING-SCRIPT:${npm[1]}`];
  }
  return pathsIn(command);
}

describe('hooks', () => {
  it('there is at least one hook file', () => expect(hooks.length).toBeGreaterThan(5));
  for (const h of hooks) {
    it(`${h.file} / ${h.name}: its command targets exist`, () => {
      const cmd = h.action.command ?? '';
      for (const t of targetsOf(cmd)) {
        expect(t.startsWith('MISSING'), t).toBe(false);
        if (!t.startsWith('script:')) expect(existsSync(resolve(root, t)), `${t} (in: ${cmd})`).toBe(true);
      }
    });
    if (h.trigger === 'PostFileSave' && h.matcher && !GUARDS_FOR_UNTRACKED.has(h.file)) {
      it(`${h.file} / ${h.name}: its matcher matches a tracked file`, () => {
        const re = new RegExp(h.matcher!);
        expect(tracked.some((f) => re.test(f)), h.matcher).toBe(true);
      });
    }
  }
});

function globToRegExp(glob: string): RegExp {
  const body = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\u0000').replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*').replace(/\u0000/g, '(?:.*/)?');
  return new RegExp(`^${body}$`);
}

describe('steering', () => {
  const files = readdirSync(resolve(root, '.kiro/steering')).filter((f) => f.endsWith('.md'));
  for (const f of files) {
    const text = readFileSync(resolve(root, '.kiro/steering', f), 'utf8');
    const front = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    const inclusion = front.match(/inclusion:\s*(\w+)/)?.[1];
    it(`${f}: has an inclusion mode`, () => expect(['always', 'fileMatch', 'manual']).toContain(inclusion));
    if (inclusion === 'fileMatch') {
      const patterns = JSON.parse((front.match(/fileMatchPattern:\s*(\[.*\])/)?.[1] ?? '[]').replace(/'/g, '"')) as string[];
      it(`${f}: every fileMatchPattern matches a tracked file`, () => {
        expect(patterns.length).toBeGreaterThan(0);
        for (const p of patterns) expect(tracked.some((t) => globToRegExp(p).test(t)), p).toBe(true);
      });
    }
  }
});

describe('spec folders', () => {
  const specs = readdirSync(resolve(root, '.kiro/specs'));
  for (const s of specs) {
    it(`${s}: has requirements, design and tasks`, () => {
      for (const f of ['requirements.md', 'design.md', 'tasks.md']) expect(existsSync(resolve(root, '.kiro/specs', s, f)), f).toBe(true);
    });
  }
});
