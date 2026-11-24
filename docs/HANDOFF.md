# Handoff: local work to the team repository

Written 2026-11-24 (KST). This page says what the branch `handoff/seunghow-1124` holds, how it
differs from the team's `main`, and what is left to do. It states only what the repository and
the checks at the end of this page show.

## Required before the deadline

Source of the conditions: the Kiroween rules, https://kiroween.devpost.com/rules (the page
answered HTTP 403 to automated fetches, so the product owner supplied the conditions below and
they are not re-read here).

1. **Deadline:** 2026-12-04 14:00 PT = 2026-12-05 07:00 KST (Kiroween submission deadline).
2. **Owner:** `gkfla2020-bit` (repository owner, team lead): merge `handoff/seunghow-1124`
   into `main`, then switch the repository to public.
3. **What the merged `main` must meet:**
   - the repository is public;
   - an open-source license that the repository's About panel shows (a `LICENSE` file at the
     root of `main`; both sides have the same MIT `LICENSE` file, byte for byte);
   - `/.kiro` at the root, committed, and not ignored by `.gitignore` (both sides track it:
     28 files here, 23 on `main`; neither side's `.gitignore` ignores any `.kiro` path).
4. **Merging.** The two histories share no ancestor, so the merge needs
   `--allow-unrelated-histories`, and each file that exists on both sides with different
   content comes up as a conflict. There are 36 such files (section 3 lists them). Files that
   exist only on `main` (86) or only here (15) do not conflict: they enter the merged tree
   as they are. That includes 46 files that spec 05 decided not to bring over (the US
   corpus, private research tooling, screenshots, the dashboard code and so on, section 3):
   decide for each whether it stays. Suggested order to resolve the 36, change it if the
   team sees a better one:
   1. **`.kiro/steering` first**, because data and code follow its rules: `journalism-grounding.md`
      and `product.md`. The two versions of `journalism-grounding.md` disagree: `main` accepts
      only Seoul Economic Daily articles as sources, with one excerpt limit (30 words), no
      excerpt-match rule, and adds a section on private research material and the sentence that
      `verified: true` means a page was opened. This branch accepts Seoul Economic Daily
      articles, BigKinds-listed outlets confirmed by a person, and official records; since the
      2026-11-23 08:55 decision other outlets' citations carry no excerpt, only our own
      sentence; a source counts as verified only when the excerpt matches word for word.
      `product.md` differs in two lines that follow the same rule. Default: this branch's
      versions. `research-data.md` (only here) and `us-corpus-sources.md` (only on `main`)
      do not conflict.
   2. **The rest of `.kiro` and `.gitignore`**: `.gitignore` (decides whether `.kiro` stays
      tracked; this branch ignores dated handoff notes, `main` adds rules for Word files and a
      private folder), then specs 01 to 03 (`main` adds the Step 1 and Step 2 addenda and ticks;
      this branch keeps the original text, and spec 05 group 8 brings the addenda back in
      edited form), hooks (`validate-lineage-json.json` differs only in its description),
      and `settings/mcp.json` (`main` adds `run_terminal_command` to `autoApprove`, spec 05 group
      6). Default: this branch's versions, then group 6 and 8 work.
   3. **`data/groups/daewoo.json` and `data/notes/daewoo-source-ledger.md`**: resolve to this
      branch's version. `main`'s copy holds other outlets' excerpts that the 08:55 rule removed.
      `main`'s other data changes are spec 05 work: six candidate excerpts are group 9 (needs a
      match check), the `meta.editor` text is group 10, and the stored `quote`, `quote_hash`,
      `retrieved_*`, `sources[]` and `verified` fields are not brought over (spec 05
      requirement 6, design "Data: field by field").
   4. **`package.json`, `package-lock.json`, `vitest.config.ts`**: resolve `package.json` by
      hand (this branch adds the `check:public` script; `main` adds scripts for the BBS, MCP,
      validator, i18n and private tooling, adds two packages for the MCP server and removes
      the two `@xterm` packages). Then regenerate the lockfile with `npm install` and use `npm
      ci` from then on. `vitest.config.ts`: `main` excludes private tests, this branch does not
      need to.
   5. **Code** (`lib/`, `components/`, `app/`, `server/`, `scripts/`): this branch carries the
      spec 05 group 1 and 2 changes (`lib/text/width.ts`, `lib/archive/`, `lib/types.ts`,
      `lib/mock/archivist.ts`, `components/Microfilm.tsx`, which carries the "Archive summary"
      label). `main` has the canvas terminal in `components/Terminal1998.tsx`, `App.tsx`,
      `layout.tsx`, `globals.css`. Note: the terminal, BBS and MCP files that exist only on
      `main` call archive functions in their old shape, which group 2 changed
      (`summarizeAffiliate(a, childCount)`, citations derived by `citationsOf`, no private or US
      types). Taking both sides as they are is expected not to typecheck (not tried). Either take `main`'s side of
      `lib/archive/` and `lib/types.ts` (which brings back the private-archive and US coupling that
      spec 05 removes), or keep this branch's side and finish spec 05 group 3 onward. The team
      decides.
   6. **Tests** (`tests/terminal/ansi`, `grid`, `parser` and two `.snap` files): this branch's
      versions are adapted to its engine.
   7. **`README.md`, `docs/DEVLOG.md`** (`LICENSE` is identical): keep this branch's README (it
      holds the pre-existing-work statement and the check result); keep both sets of DEVLOG
      entries.
   Then, on the merged tree: `npm ci`, `npm run typecheck`, `npm test`, `npm run check:public`
   (the mode that reads the private pattern list: run by whoever holds the list; the public
   mode needs no list), and `npm run validate:data` once `scripts/validate-data.ts` exists in
   the merged tree.
5. **After the merge, before the switch to public:**
   - `git ls-tree -r --name-only main -- .kiro` lists the specs, hooks, steering files and
     `settings/mcp.json`;
   - `git check-ignore -v` run on every `.kiro` path prints nothing;
   - the repository's About panel shows the license.
6. **Before the switch to public, check the history.** Making the repository public publishes
   the full history of every branch, not only the current files, and `npm run check:public`
   scans only the current files. Someone must review the history of `main` and of every branch
   that will be public, and decide to keep it or rewrite it. Rewriting `main` needs a force
   push and is the repository owner's decision. The history of this branch holds material
   that earlier rules allowed and the current files no longer hold; the specifics are in a
   private note for the owner, not in this file.
   Four commits on `main` carry a personal e-mail address as author: `01faeae`, `518047c`,
   `421275c` and `7ddeaab`. The address holder confirmed on 2026-11-24 that it is their own
   address. Whether it may be exposed is for the address holder and the team lead
   (`gkfla2020-bit`) to decide. The other 27 commits of `main` (the 27 that the GitHub commits
   API shows as authored by `gkfla2020-bit`, among them the merge `da71112`) carry a different
   personal address as author; the same question applies to it. This branch holds no such
   address: every author and committer address here is a GitHub noreply address.

## 1. What this branch is

- It is the local repository's `main` at the moment of the handoff, pushed to the team
  repository as the new branch `handoff/seunghow-1124`. The team's `main` is not touched.
- Every commit carries a GitHub noreply address for both author and committer. Port commits are
  authored by `gkfla2020-bit`; all other commits are authored by `seunghow`.
- It has no common history with the team's `main` (`git merge-base` finds nothing). The first
  commits here are rewritten copies of the four oldest commits of that `main` (same subjects
  and author dates; no other commit on `main` has an earlier author date). How this branch
  goes into `main` is the team's decision (the top of this page lists the steps the owner of
  the repository was asked to take).
- On 2026-11-24 11:19 KST the product owner changed the plan: the spec 05 port stops after
  group 2, the local work goes to GitHub as this branch today, and the next work goes to the
  teammates. Nothing of spec 05 group 3 or later is started.
- The team's `main` at the time of the handoff was `a78df27` (31 commits, 171 files). The
  remote also had the branch `feat/terminal-engine` at the same commit.

## 2. Commits

42 commits at the pushed head: the 38 local commits up to `effe472`, plus the handoff commits
after it (stage 9). Stages in order, with first and last SHA:

| # | Stage | Commits | First .. last | What they hold |
|---|---|---|---|---|
| 1 | History cleanup and specs 01 to 04 | 14 | `e7b52cc` .. `59c2b97` | Specs, steering, hooks, data, mockup, research-data rules; spec 04 requirements, design and tasks; the 2026-11-23 decisions |
| 2 | The 2026-11-23 excerpt decision | 5 | `346da03` .. `0e05547` | Other outlets' citations carry our own sentence and no excerpt; screens and types relabelled; spec 04 approval |
| 3 | `KIRO_USAGE.md` | 1 | `e7cfe1b` | How Kiro was used |
| 4 | Public-file guard and pre-publication cleanup | 2 | `de03718` .. `91d2742` | `npm run check:public` with tests; internal path and file name removed from the ledger |
| 5 | Spec 05 drafts and approval | 2 | `b8591ab` .. `84393e6` | Requirements, design, tasks; the owner's answers |
| 6 | Port step 0 | 2 | `6f54ac2`, `00e21b5` | Baseline run, hook observation (the second landed after group 1) |
| 7 | Port group 1: text and grid | 6 | `5f8869d` .. `b2eb693` | CP949 width, 80x25 grid, ANSI writer, parser; adapted tests and snapshots |
| 8 | Port group 2: archive layer | 6 | `b4dd43d` .. `effe472` | Archive types, repository, summary, the derived citation view, property test P4 |
| 9 | Handoff | 4 | the handoff commits after `effe472` | `README.md` (`a454d9b`); `docs/KIRO_USAGE.md` (`fc067a0`); this page, `docs/DEVLOG.md` lines and the spec 05 status lines (`d9d1ffa`); and one commit after those that corrects the README, `docs/KIRO_USAGE.md` and this page |

Port commits (authored by `gkfla2020-bit`): `5f8869d`, `463dafc`, `b4dd43d`. The adaptation and
test commits that follow them carry this repository's identity.

## 3. Differences from main

`git diff --name-status origin/main HEAD` was read on 2026-11-24 against `a78df27`.

| Class | Files |
|---|---|
| In both, content differs | 36 |
| In both, identical | 49 |
| Only on this branch | 15 |
| Only on main | 86 |

### In both, content differs (36), in the order of the top block
- `.kiro/steering` (2): `journalism-grounding.md`, `product.md`.
- Rest of `.kiro` and `.gitignore` (9): `.gitignore`, `.kiro/hooks/validate-lineage-json.json`,
  `.kiro/settings/mcp.json`, `.kiro/specs/01-terminal-resurrection/requirements.md` and
  `tasks.md`, `.kiro/specs/02-lineage-graph-engine/design.md`, `requirements.md` and `tasks.md`,
  `.kiro/specs/03-grounded-ai-archivist/requirements.md`.
- Data (2): `data/groups/daewoo.json`, `data/notes/daewoo-source-ledger.md`.
- Packages (3): `package.json`, `package-lock.json`, `vitest.config.ts`.
- Code (13): `app/globals.css`, `app/layout.tsx`, `components/App.tsx`, `components/Microfilm.tsx`,
  `components/Terminal1998.tsx`, `lib/archive/archive-types.ts`, `lib/archive/load.ts`,
  `lib/archive/repo.ts`, `lib/archive/summary.ts`, `lib/mock/archivist.ts`,
  `lib/terminal/engine.ts`, `lib/text/width.ts`, `lib/types.ts`.
- Tests (5): `tests/terminal/ansi.test.ts`, `grid.test.ts`, `parser.test.ts`, and the `.snap`
  files of `ansi.test.ts` and `grid.test.ts`.
- Documents (2): `README.md`, `docs/DEVLOG.md`.

### In both, identical (49)
`.gitattributes`, `LICENSE`, `next.config.ts`, `postcss.config.mjs`, `tsconfig.json`,
`app/icon.svg`, `app/page.tsx`, 6 files in `components/` (`ArchivistPanel`, `CompanyPanel`,
`LineageGraph`, `LineageList`, `ModernAtlas`, `TopBar`), `data/verification/atlas-groups.json`,
`docs/mockup/` (README and 14 screenshots), 2 hooks (`check-i18n-parity`, `guard-kiro-gitignore`),
specs 01 design and 03 design and tasks, 4 steering files (`multilingual-glossary`,
`retro-ux-accessibility`, `structure`, `tech`), `lib/lineage/dates.ts`, `lib/mock/lineage-state.ts`,
`lib/sources/article-page.ts`, `lib/text/cp949.ts`, 4 files in `lib/terminal/` (`ansi`, `format`,
`grid`, `parser`; byte-identical because the port commit copied them verbatim),
`scripts/research/fetch-articles.ts`, `scripts/research/find-in-cache.ts`,
`tests/terminal/cp949.test.ts`.

These lists were read before this branch's handoff commits. Those commits change
`README.md`, `docs/KIRO_USAGE.md`, `docs/DEVLOG.md`, the three spec 05 files and add
`docs/HANDOFF.md`. `README.md` and `docs/DEVLOG.md` are already in the first list;
`docs/HANDOFF.md` is a new file that exists only on this branch.

### Only on this branch (15, before the handoff commits)
`.kiro/hooks/public-file-guard.json`, `.kiro/hooks/validate-research-ingest.json`,
`.kiro/specs/04-research-ingest/` (3 files), `.kiro/specs/05-teammate-port/` (3 files),
`.kiro/steering/research-data.md`, `data/README.md`, `docs/KIRO_USAGE.md`,
`scripts/check-public-files.mjs`, `tests/check-public-files.test.ts`,
`tests/properties/citations.test.ts`, `tests/terminal/width.test.ts`.

### Only on main (86)
Each row says which spec 05 group would port the files, or which requirement excludes them.
"Not covered" means spec 05 says nothing about the file.

| Files on main only | Count | Spec 05 |
|---|---|---|
| `lib/terminal/commands.ts`, `navigation.ts`, `session.ts`, `stream.ts`, `keys.ts`, `vt.ts` | 6 | Group 3 |
| `tests/terminal/helpers.ts`, `ksc5601-boundary.test.ts`, `perf.test.ts`, `perf-measure.ts`, `stream.test.ts`, the five snapshot tests (`navigation`, `source`, `to2026-help`, `trace`, `whois-lineage`) | 10 | Group 3 |
| Five `.snap` files of those snapshot tests | 5 | Group 3 (regenerated, never copied) |
| `server/bbs/connection.ts`, `index.ts`, `ssh.ts`, `telnet.ts`; `tests/bbs/server.test.ts`, `transport.test.ts`, `vt-screen.ts` | 7 | Group 4 |
| `scripts/check-i18n.ts`, `check-gitignore.mjs`, `hooks/guard-gitignore.mjs`, `lib/kiro-ignore.mjs`, `validate-data.ts`, `mcp/lineage-mcp.ts`; `tests/data/validate.test.ts`, `tests/tools/mcp.test.ts` | 8 | Group 6 |
| `lib/terminal/render.ts`, `tests/terminal/render.test.ts` | 2 | Group 7 (canvas renderer) |
| `.kiro/hooks/test-terminal-transports.json` | 1 | Group 8 |
| `.kiro/hooks/guard-private-research.json`, `.kiro/hooks/validate-us-corpus.json` | 2 | Excluded (16.4) |
| `.kiro/steering/us-corpus-sources.md` | 1 | Excluded (4.4, open question 12) |
| `data/global/us-corpus.json`, `lib/archive/global.ts`, `tools/collect-sec.ts`, `tests/data/us-corpus.test.ts`, `tests/terminal/us.snap.test.ts` and its `.snap` | 6 | Excluded (4.4, 14.2) |
| `tools/import-research.ts`, `tools/review.ts`, `app/api/private-archive/route.ts`, `lib/archive/private-load.server.ts`, `lib/archive/client-private.ts`, `vitest.private.config.ts`, `tests/private/private-archive.test.ts`, `tests/fixtures/private-archive.fixture.ts`, `tests/tools/review.test.ts` | 9 | Excluded (17.1, 14.2) |
| `scripts/check-no-private.mjs`, `tests/tools/check-no-private.test.ts` | 2 | Excluded (design, "Hooks and guards"; 14.2) |
| `scripts/migrate-sources.ts` | 1 | Excluded (4.7) |
| `components/Dashboard2026.tsx`, `components/MorphOverlay.tsx`, `components/dash/InspectorPanel.tsx`, `components/dash/LineageFlow.tsx`, `lib/graph/build.ts`, `lib/graph/inspector.ts`, `lib/terminal/morph.ts`, `tests/graph/build.test.ts`, `tests/terminal/morph.test.ts` | 9 | Excluded from spec 05 (4.6, 14.2); planned for the next spec (section 5) |
| `docs/DEMO.md` and 15 screenshots in `docs/screens/` | 16 | Excluded (4.3); task 11.5 writes a new DEMO page |
| `docs/source-access-check.md` | 1 | Not covered |

Groups 3 to 8 total 39 files, exclusions 46, not covered 1.

## 4. Remaining spec 05 work

Groups 1 and 2 are ticked in `.kiro/specs/05-teammate-port/tasks.md`. Task 0.5 (record the
teammate's consent and affiliation) is still open. Groups 3 to 11:

| Group | Title |
|---|---|
| 3 | Terminal core and the 2400 bps terminal |
| 4 | BBS |
| 5 | BBS hardening |
| 6 | Scripts, validator and MCP server |
| 7 | Web terminal renderer (the owner chose the canvas renderer; `tech.md`, `product.md` and spec 01 design D1 and D2 are amended only when group 7 runs) |
| 8 | Specs, hooks and steering |
| 9 | Data candidates (needs a match check) |
| 10 | `meta.editor` (needs the owner's approval) |
| 11 | Documents after the port |

Owner checkpoints:

- **5.11**: confirm or change the default BBS numbers (global 32; per address 4 concurrent and
  10 new per minute; 16 before the shell; 30 s to reach the shell; 30-minute session; 4,096
  address-table entries) and write them to `docs/DEVLOG.md`.
- **9.2**: for each of the six English-edition sources that match within 30 words, the owner
  approves the proposed citation line before `data/groups/daewoo.json` changes.
- **10.1**: the owner approves the new `meta.editor` text and the removal of the mentions of
  the review tool in the source ledger.

Notes from group 2 that later groups must know:

- `summarizeAffiliate(a, childCount)`: the teammate's `commands.ts` calls it with
  `(a, repo.eventsFor(c), children)`. Group 3 must pass `(a, children)`.
- `ArchiveEvent.sources` is now `CitationView[]` (derived by `citationsOf`), not `SourceRef[]`
  with `quote` and `verified`. `SourceRef`, `AccessState`, `Company.roster`, `Company.global`,
  `repo.eventsFor`, `repo.roster()` and `repo.corpus` are gone. The verbatim `commands.ts` and
  the ported tests will not compile until group 3 adapts them (tasks 3.7 and 3.8).
- `createRepo(group, records)` takes verification records. `PublicRepo` has none, so every
  status is `none`.
- `VerificationRecord` (`{ id, excerptCheck }`) is an assumed shape, marked with a shortcut
  comment. Fix it when `verify:sources` writes the first real `data/verification/sources.json`.
- `citationsOf` forces `excerpt: null` for a wire story. The group 6 validator must still
  reject such data.
- `PUBLIC_COUNT_DOC` (`sed-12499840`) is still used by `countClaimSources()`. Whether it is the
  right count article for the terminal is a group 3 question.
- The teammate's `date_kind` was dropped because no public event has one. Nobody confirmed that
  no later-ported test reads it.
- A company's `country` stays `'KR'` because the ported menus pass it.

Open question 14 (the teammate's consent to the copies being committed here, and their
affiliation) is still awaiting confirmation. It is not a condition for pushing this branch.

## 5. Planned, not started

- The next spec: the dashboard (`Dashboard2026`), `lib/graph` and `MorphOverlay` (the owner's
  answer to open question 10, target 2026-11-28). It is not written. Spec numbering: 06 stays
  reserved for deployment.
- Spec 06 (deployment) is not written.

## 6. Review items approved on 2026-11-24

| # | Item | Detail | Owner |
|---|---|---|---|
| | Merge this branch into `main`, then switch the repository to public | See the top of this page | gkfla2020-bit |
| | Hook check in the Kiro IDE | Steps in section 7.1 | a teammate (not seunghow) |
| a | Port `scripts/verify-sources.ts` from main | `npm run verify:sources` writes `data/verification/sources.json`. Finding: the script does not exist on `main` either. `package.json` lists `verify:sources` on both sides, but `scripts/verify-sources.ts` is on neither, and `main`'s source ledger says it is not written yet. It has to be written (spec 02 task 2.4). | |
| b | `evt-2001-08-23-dsme-exit` date | Day precision (2001-08-23) only if the primary print source is secured; otherwise year precision (2001). | |
| c | Turn the six turning points into events | The list of six was not found in this branch or on main (see the note below the table). | |
| d | Replace the two Naver copies | The Dongbu main-contract source (`naver-011-0002294063`) and the KAMCO-closing source (`naver-011-0002304834`), recorded in the source ledger as Seoul Economic Daily via Naver News, are replaced with the Seoul Economic Daily original, DART or another primary source. They support `evt-2013-02-15-dongbu`. This replaces the port step 0 decision of 2026-11-24 to keep the Naver copies. | |
| e | Put the nine-axis mapping table into code | The table was not found in this branch or on main (see the note below the table). | |

Notes for c and e. Searched: all Markdown, data and TypeScript files on this branch and on
`a78df27`. On both sides 18 of the 62 events carry `key: true` (the flag for "a key turning
point"), which is not six. The word "nine" next to an axis or mapping appears nowhere. The only
mapping table in the repository is the research-row mapping table of spec 04 (design, "Mapping
table"), which links exchange rows to archive IDs and is a different thing. If the six turning
points and the nine-axis table exist, they are in material this repository does not hold.

## 7. Other open items

- **`session.test.ts` and "11-23".** No file with that name exists on this branch or on main,
  and none appeared in either history. On main, four test lines pass the fixed date
  `2026-11-23` to `boot()`: `tests/bbs/transport.test.ts` lines 30 and 55, and
  `tests/terminal/navigation.snap.test.ts` lines 11 and 20. `boot(today)` in
  `lib/terminal/session.ts` only prints the string in the banner, so nothing computes from it;
  the effect is that the ported snapshot holds that date and a banner date check would pass
  against a stale value. Nothing here fails today because group 3 is not ported. Confirm which
  file the team means.
- **Issue #1** ("[안건] 심사위원용 BBS(SSH·telnet) 외부 공개 여부", in English: whether to open the
  judges' BBS over SSH and telnet to the outside). The issue is open and says the decision is
  undecided. The product owner's position for this handoff: a public web page over HTTPS is
  required; SSH and telnet are on hold. Hosting, cost, an owner and a security review are still
  to be decided (spec 06).
- **`docs/KIRO_USAGE.md`**: sections 2, 4, 5 and 8 and the opening lines are true at this
  branch's head. After the merge they have to be rewritten again from what the merged
  repository shows (spec 05 task 11.1). README lines that say there are no automated tests or
  no SSH or telnet server are fixed in task 11.2.
- **Summary sentences.** A person compares the 15 Yonhap summary sentences in
  `data/groups/daewoo.json` with the private excerpts before the demo.
- **MCP entry (spec 04 requirement 11.3).** If `scripts/mcp/lineage-mcp.ts` is not built by
  2026-11-30, the `lineage-archive` entry is removed from `.kiro/settings/mcp.json` before
  submission. The script exists only on `main` (spec 05 group 6), not on this branch. After the
  merge the team either confirms that the server runs from the merged tree or removes the entry.
- **`npm run validate:data`** exits 1 until group 6 adds `scripts/validate-data.ts`.

### 7.1 Hook check: steps for a teammate (not seunghow)

Why: nothing in the repository says a hook ran. Kiro's documentation says the file triggers
(File Create, File Save) run in the Kiro IDE and in Kiro CLI V3
([hooks](https://kiro.dev/docs/hooks/), [trigger types](https://kiro.dev/docs/hooks/types/)),
and the Kiro Crew documentation, as `docs/DEVLOG.md` records it, says Kiro Crew's file
triggers never fire. So do this in the Kiro IDE, not in Kiro Crew.
The documentation says the file triggers fire when "the agent" creates, saves or modifies a
file. It does not say whether a person's own save in the editor fires them. Try an agent edit
first (ask the agent in the Kiro chat to make each edit below), then try a save by hand and
write down which of the two fired. A Pre Tool Use hook fires on an agent tool use only.

**Steps**

1. Open the merged `main` at the repository root in the Kiro IDE. If a workspace trust prompt
   appears, trusting the workspace is your decision.
2. Confirm that every hook in the table below is listed under Agent Hooks.
3. For each row, do the action in the "To fire it" column. Use probe files that are never
   committed (the names below start with `zz-hook-probe`).
4. Capture the Agent Hooks panel and the hook's output. A firing of `public-file-guard` shows
   `check:public` naming the probe file and exiting 1.
5. Delete every probe and restore every file you touched (`git status` must be clean).
6. For each hook seen firing, add one line to `docs/DEVLOG.md` (date, Kiro IDE version, outcome)
   and change that hook's row in the table of `docs/KIRO_USAGE.md` section 4 to "seen firing
   (DEVLOG, date)". A hook that did not fire stays "defined, execution not confirmed", with a
   DEVLOG line that says what was tried.

**Hooks on this branch (7 entries in 5 files)** and, after the merge, `main`'s extra ones

| File and entry | Trigger | What the matcher selects | Command | Script here / on main | To fire it | What a firing looks like |
|---|---|---|---|---|---|---|
| `check-i18n-parity.json`: Check i18n parity on save | PostFileSave | A file in a messages folder under `lib/i18n`, or a group data file in `data/groups` | `npm run --silent check:i18n` | no / yes | Agent edit of `data/groups/zz-hook-probe.json` (create it with `{}`, then edit it) | Output of the i18n check listing missing fields |
| `guard-kiro-gitignore.json`: Block .gitignore edits that would hide .kiro | PreToolUse | The agent's file-writing tools | `node scripts/hooks/guard-gitignore.mjs` | no / yes | Ask the agent to add the line `.kiro/` to `.gitignore` | The write is refused with a message that the change would hide `.kiro` (exit 2). If it is not refused, run `git restore .gitignore` at once. |
| `guard-kiro-gitignore.json`: Re-check .gitignore after save | PostFileSave | The file `.gitignore` at any level | `npm run --silent check:gitignore` | no / yes | Save `.gitignore` after adding the line `.kiro/` by hand, then remove the line | A failure naming `.kiro` as hidden (exit 1); with the line removed it reports OK |
| `public-file-guard.json`: Warn when internal material is created | PostFileCreate | New files that look like internal material: research folders, internal folders, review and run notes, `.jsonl` files, dated handoff notes, `.env` files | `npm run --silent check:public` | yes / no | Agent creates `zz-hook-probe.jsonl` at the root | `check:public` names `zz-hook-probe.jsonl` and exits 1 |
| `public-file-guard.json`: Warn when internal material is saved | PostFileSave | The same file names | `npm run --silent check:public` | yes / no | Agent edits `zz-hook-probe.jsonl` | The same finding |
| `validate-lineage-json.json`: Validate lineage JSON on save | PostFileSave | A group data file in `data/groups` | `npm run --silent validate:data` | no / yes | The same probe as the i18n row (it fires both hooks) | The validator's issue list for the probe (non-zero exit) |
| `validate-research-ingest.json`: Validate research ingest on save | PostFileSave | `lib/types.ts`, files in `lib/ingest`, or `scripts/research/ingest*` | `npm run --silent validate:research` | no / no | Agent adds a blank line to `lib/types.ts`, then `git restore lib/types.ts` | A "missing script" error: the script behind it exists on neither side yet, so a firing shows as a failure |
| `guard-private-research.json` (main only): Block private research from entering the repo | PreToolUse | The agent's shell tools | `node scripts/check-no-private.mjs`, exit 2 to block | no / yes | Ask the agent to run `git status` | The scan runs before the command; a block shows exit 2 |
| `guard-private-research.json` (main only): Re-check after save | PostFileSave | Every file | `npm run --silent check:private` | no / yes | Any agent edit of a probe | The scan's result |
| `test-terminal-transports.json` (main only) | PostFileSave | A TypeScript file in `lib/terminal` or `server/bbs` | `npx vitest run tests/terminal tests/bbs --reporter=dot` | no (runs `vitest`; the `tests/bbs` folder exists only on main) / yes | Agent adds a blank line to a file in `lib/terminal`, then restore it with git | Vitest output |
| `validate-us-corpus.json` (main only) | PostFileSave | A JSON file in `data/global` | `npm run --silent validate:data` | no / yes | Agent edits `data/global/zz-hook-probe.json` | The validator's issue list |

Spec 05 excludes the two `guard-private-research.json` entries and `validate-us-corpus.json` from
the port, so whether they stay after the merge is the team's decision; test only those that
remain. If a hook's command fails because its script is missing, that still shows the hook
fired; write that down as the outcome.

## 8. History notes

Rewritten history, not changed again for this push.

- The history of this branch holds material that earlier rules allowed and the current files do
  not: other outlets' excerpts in older versions of the data file, a sentence in a test file
  that the owner decided to leave in its commit, and an internal path and file name in older
  versions of the source ledger. The specifics are in a private note for the owner, not here.
- The current files hold none of it, with one exception: the review-tool wording in
  `meta.editor` and in the ledger, which task 10 removes (checkpoint 10.1 in section 4).
  `npm run check:public` passes with and without the private list.
- No private research file, no `.env` file and no dated handoff note appears in any commit.
  Every author and committer address in this branch is a GitHub noreply address.
- On `main`, four commits (`01faeae`, `518047c`, `421275c`, `7ddeaab`) carry a personal e-mail
  address as author, which its holder confirmed on 2026-11-24 is their own; whether it may be
  exposed is for the address holder and the team lead (`gkfla2020-bit`) to decide. The other 27
  commits of `main` carry a different personal address (top block, item 6).

## 9. Checks at handoff

Final run on the content of the pushed head, 2026-11-24 from 12:20 to 12:21 KST (Node v22.17.1,
npm 11.4.2). It ran on a working tree that holds every file of the pushed head, taken just before
the commit that holds this table; only this section differs. The commits before it are `effe472`
(the 38 local commits) and the handoff commits `a454d9b`, `fc067a0` and `d9d1ffa`. The same
checks, run on `d9d1ffa` and on the 38 commits' head, gave the same results.

| Check | Result |
|---|---|
| `npm test` | exit 0; 7 test files, 103 tests passed (16.6 s) |
| `npm run typecheck` | exit 0 |
| `npm run check:public`, public rules only (no private list) | exit 0; 101 files checked; "private list skipped" |
| `npm run check:public`, with the private pattern list | exit 0; 101 files checked; 4 patterns used. This mode needs a list that is not in the repository: run by whoever holds the list. |
| `git diff --check` | exit 0 |
| `npm run validate:data` | exit 1, as expected: `scripts/validate-data.ts` does not exist on this branch (module not found). It arrives with spec 05 group 6, or from `main`. |

Not run: `npm run build`, `npm run check:i18n` and `npm run check:gitignore` (their scripts are
not in this branch), `npm run verify:sources` (the script is on neither side), and any hook
(section 7.1).