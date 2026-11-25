// Fixture tests for scripts/check-public-files.mjs (spec 04 task 8.1).
// Every fixture is made up and built in a throwaway git repository outside this repository.
// Strings that the guard itself looks for are assembled from pieces so this file stays clean.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const SCRIPT = join(process.cwd(), 'scripts', 'check-public-files.mjs');
const INTERNAL = '_internal';
const PATTERNS = `${INTERNAL}/public-guard-patterns.txt`;
let repo: string;
let research: string;

function put(base: string, path: string, text = 'made-up fixture\n') {
  const abs = join(base, path);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, text);
}

function run(env: Record<string, string> = {}, args: string[] = []) {
  const clean = { ...process.env, ...env };
  if (!('ATLAS_RESEARCH_DIR' in env)) delete clean.ATLAS_RESEARCH_DIR;
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: repo, env: clean, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'guard-repo-'));
  research = mkdtempSync(join(tmpdir(), 'guard-research-'));
  execFileSync('git', ['init', '-q'], { cwd: repo });
});
afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
  rmSync(research, { recursive: true, force: true });
});

describe('file names (requirement 10.1)', () => {
  it('passes a clean repository and says the private list was skipped', () => {
    put(repo, 'README.md');
    put(repo, 'tests/fixtures/rows.jsonl');
    put(repo, '.env.example');
    const r = run();
    expect(r.code).toBe(0);
    expect(r.out).toContain('private list skipped');
  });

  it.each([
    'research/raw/a.md',
    'research/review/a.md',
    'research/meta/a.md',
    'research/verify/a.md',
    'research/jsonl/a.md',
    `sub/${INTERNAL}/a.md`,
    'A1_검수결과.md',
    'RUN_LOG_20260101.md',
    'RUN_PROMPT_a.md',
    'A1_다음작업.md',
    '00_설계_및_실행가이드.md',
    '00_읽어주세요.md',
    'ASIDE_명령.md',
    '전달_안내.md',
    '빅카인즈_목록.md',
    'data/rows.jsonl',
    'docs/HANDOFF_20260101.md',
    '.env',
    '.env.local',
  ])('flags %s', (path) => {
    put(repo, path);
    const r = run();
    expect(r.code).toBe(1);
    expect(r.out).toContain(path);
  });

  it('does not flag an ignored file, but flags a tracked file even when ignored', () => {
    put(repo, '.gitignore', 'data/rows.jsonl\nsecret.env\n');
    put(repo, 'data/rows.jsonl');
    expect(run().code).toBe(0);
    put(repo, '.env', 'x\n');
    execFileSync('git', ['add', '-f', '.env'], { cwd: repo });
    expect(run().out).toContain('.env');
  });

  it('never edits .gitignore', () => {
    put(repo, '.gitignore', 'node_modules\n');
    put(repo, 'research/raw/a.md');
    const before = createHash('sha256').update(readFileSync(join(repo, '.gitignore'))).digest('hex');
    expect(run().code).toBe(1);
    const after = createHash('sha256').update(readFileSync(join(repo, '.gitignore'))).digest('hex');
    expect(after).toBe(before);
  });

  it('accepts and ignores arguments', () => {
    put(repo, 'README.md');
    expect(run({}, ['some/file.md', '--whatever']).code).toBe(0);
  });
});

describe('file contents (public patterns)', () => {
  const drive = 'C:' + '\\' + 'Users' + '\\' + 'someone' + '\\' + 'work';
  const home = '/' + 'home' + '/' + 'someone' + '/work';
  const internalName = '_internal' + '/' + 'made-up-name.json';
  const mail = 'someone' + '@' + 'example.test';

  it.each([
    ['local drive path', `see ${drive}`],
    ['home-folder path', `see ${home}`],
    ['private _internal file name', `kept in ${internalName}`],
    ['e-mail address', `write to ${mail}`],
  ])('flags %s with file and line, without echoing the match', (label, text) => {
    put(repo, 'notes.md', `first line\n${text}\n`);
    const r = run();
    expect(r.code).toBe(1);
    expect(r.out).toContain(`notes.md:2  [${label}]`);
    expect(r.out).not.toContain('someone');
    expect(r.out).not.toContain('made-up-name');
  });

  it('does not flag a folder name without a file name', () => {
    put(repo, 'notes.md', 'the _internal/ area of the research folder\n');
    expect(run().code).toBe(0);
  });
});

describe('private list', () => {
  const secret = 'Zzyzx-Made-Up-Name';

  it('flags a match in contents and in file names and never prints the pattern or the match', () => {
    put(research, PATTERNS, `# comment\n\n${secret}\n`);
    put(repo, 'notes.md', `a line with ${secret} in it\n`);
    put(repo, `${secret}.md`);
    const r = run({ ATLAS_RESEARCH_DIR: research });
    expect(r.code).toBe(1);
    expect(r.out).toContain('private list used (1 patterns)');
    expect(r.out).toContain('notes.md:1  [private pattern 1]');
    expect(r.out).not.toContain('a line with');
    expect(r.out.split(secret).length - 1).toBe(1); // only the file name line, which is a path
  });

  it('runs public patterns only when the patterns file is absent', () => {
    put(repo, 'notes.md', `${secret}\n`);
    const r = run({ ATLAS_RESEARCH_DIR: research });
    expect(r.code).toBe(0);
    expect(r.out).toContain('private list skipped');
  });

  it('refuses a research folder inside the repository', () => {
    put(repo, `inside/${PATTERNS}`, `${secret}\n`);
    const r = run({ ATLAS_RESEARCH_DIR: join(repo, 'inside') });
    expect(r.code).toBe(1);
    expect(r.out).toContain('inside the repository');
  });

  it('fails on an invalid pattern and names only the line number', () => {
    put(research, PATTERNS, 'ok\n(unclosed\n');
    const r = run({ ATLAS_RESEARCH_DIR: research });
    expect(r.code).toBe(1);
    expect(r.out).toContain('line 2');
    expect(r.out).not.toContain('unclosed');
  });
});
