// Public-file guard (`npm run check:public`), spec 04 requirement 10 and task 8.1.
//
// Reads the files git tracks plus the files it does not ignore, and exits 1 listing every
// offender. Two kinds of check:
//   1. File names: the internal-material list of requirement 10.1 (same list as the
//      `.kiro/hooks/public-file-guard.json` matchers; `*.jsonl` is allowed under
//      tests/fixtures/ and `.env.example` is allowed).
//   2. File contents: local drive paths, home-folder paths, private `_internal/` file names
//      and e-mail addresses (public patterns), plus an optional private list.
//
// The private list (one regular expression per line, `#` starts a comment) holds patterns
// that would themselves reveal names, addresses or private file names, so it is never
// committed. It is the file `public-guard-patterns.txt` in the `_internal` subfolder of the
// folder named by ATLAS_RESEARCH_DIR (outside this repository). When it is absent the public
// checks still run and the output says the private list was skipped.
//
// Output never repeats the text that matched: only file, line and rule. It never edits
// .gitignore. Arguments passed by the hook are accepted and ignored: the whole repository
// is always checked. Node built-ins only.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, resolve, isAbsolute } from 'node:path';

const NAME_RULES = [
  ['research raw/review/meta/verify/jsonl folder', /(^|\/)research\/(raw|review|meta|verify|jsonl)\//],
  ['_internal folder', /(^|\/)_internal\//],
  ['review result (*_검수*.md)', /_검수[^/]*\.md$/],
  ['run log or prompt', /RUN_(LOG|PROMPT)_[^/]*\.md$/],
  ['next-task note', /_다음작업\.md$/],
  ['research guide or bundle note', /00_(설계_및_실행가이드|읽어주세요)\.md$|(ASIDE_명령|전달_안내)\.md$/],
  ['worklist (빅카인즈_*.md)', /빅카인즈_[^/]*\.md$/],
  ['*.jsonl outside tests/fixtures/', /\.jsonl$/, (p) => !p.startsWith('tests/fixtures/')],
  ['handoff note', /(^|\/)docs\/HANDOFF_[^/]*\.md$/],
  ['.env file', /(^|\/)\.env(\.[^/]+)?$/, (p) => p.split('/').pop() !== '.env.example'],
];

const CONTENT_RULES = [
  ['local drive path', /[A-Za-z]:\\{1,2}(?:Users|Documents and Settings)\\{1,2}/],
  ['home-folder path', /(?:^|[\s"'`(=:])\/(?:Users|home)\/[A-Za-z0-9._-]+\//],
  ['private _internal file name', /_internal[\\/][^\s`'")\]]*\.(?:json|jsonl|md|csv|txt)\b/],
  ['e-mail address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/],
];

// Third-party license texts must be shipped verbatim, and they name their authors with an e-mail
// address (SIL OFL 1.1 for the Galmuri font, spec 06 task 5.1). They are skipped by exact path only.
const SKIP_CONTENT = new Set(['package-lock.json', 'frontend/public/fonts/galmuri/OFL.txt']);
const MAX_CONTENT_BYTES = 2 * 1024 * 1024;

const git = (args, cwd) =>
  execFileSync('git', ['-c', 'core.quotepath=off', ...args], { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const lines = (out) => out.split('\0').filter(Boolean);

function loadPrivatePatterns(root) {
  const dir = process.env.ATLAS_RESEARCH_DIR;
  if (!dir) return { patterns: [], note: 'private list skipped (ATLAS_RESEARCH_DIR is not set)' };
  // Compare real paths: on macOS /var is a link to /private/var, and git prints the real one
  // (found when the 2026-11-25 merge ran this test on macOS).
  const real = (p) => {
    try {
      return realpathSync(p);
    } catch {
      return resolve(p);
    }
  };
  const rel = relative(real(root), real(dir));
  if (rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))) {
    return { error: 'ATLAS_RESEARCH_DIR is inside the repository; it must be outside' };
  }
  const file = join(resolve(dir), '_internal', 'public-guard-patterns.txt');
  if (!existsSync(file)) return { patterns: [], note: 'private list skipped (patterns file not found)' };
  const patterns = [];
  const rows = readFileSync(file, 'utf8').split(/\r?\n/);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i].trim();
    if (!row || row.startsWith('#')) continue;
    try {
      patterns.push(new RegExp(row, 'u'));
    } catch {
      return { error: `private list: invalid regular expression on line ${i + 1}` };
    }
  }
  return { patterns, note: `private list used (${patterns.length} patterns)` };
}

const root = git(['rev-parse', '--show-toplevel'], process.cwd()).trim();
const priv = loadPrivatePatterns(root);
if (priv.error) {
  console.error(`check:public: ${priv.error}`);
  process.exit(1);
}

const tracked = lines(git(['ls-files', '-z'], root));
const untracked = lines(git(['ls-files', '-z', '--others', '--exclude-standard'], root));
const files = [...new Set([...tracked, ...untracked])].sort();

const findings = [];
for (const path of files) {
  for (const [label, re, applies] of NAME_RULES) {
    if (re.test(path) && (!applies || applies(path))) findings.push(`${path}  [${label}]`);
  }
  priv.patterns.forEach((re, i) => {
    if (re.test(path)) findings.push(`${path}  [private pattern ${i + 1}, in the file name]`);
  });

  const abs = join(root, path);
  if (SKIP_CONTENT.has(path) || !existsSync(abs)) continue;
  const st = statSync(abs);
  if (!st.isFile() || st.size > MAX_CONTENT_BYTES) continue;
  const buf = readFileSync(abs);
  if (buf.includes(0)) continue;
  buf.toString('utf8').split(/\r?\n/).forEach((text, n) => {
    for (const [label, re] of CONTENT_RULES) if (re.test(text)) findings.push(`${path}:${n + 1}  [${label}]`);
    priv.patterns.forEach((re, i) => {
      if (re.test(text)) findings.push(`${path}:${n + 1}  [private pattern ${i + 1}]`);
    });
  });
}

console.log(`check:public: ${files.length} files checked; ${priv.note}`);
if (findings.length) {
  console.log(`check:public: ${findings.length} finding(s). Remove or move the material; do not edit .gitignore to hide it.`);
  for (const f of findings) console.log(`  ${f}`);
  process.exit(1);
}
console.log('check:public: ok');
