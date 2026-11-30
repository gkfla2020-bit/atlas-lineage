# How Kiro was used in this repository

This page describes only what the repository holds: `.kiro/specs`, `.kiro/steering`,
`.kiro/hooks`, `.kiro/settings/mcp.json`, `docs/DEVLOG.md`, the git history and the code. Each
statement names its file or commit. Where the repository does not settle a point, the page
says "not recorded". It is true at the head of the branch that carries it; the commits it
names are in that branch.

Commit hashes are the ones in this branch. The history rewrite recorded in `docs/DEVLOG.md`
("History rewritten before the repository goes public") changed every hash, so older notes
may cite hashes that no longer exist. Commit times are the commit timestamps, not the time
the work was done.

## 1. What was used

| Kiro feature | In this repository |
|---|---|
| Specs | Five specs in `.kiro/specs/`, each with `requirements.md`, `design.md` and `tasks.md` (01 to 05). |
| Steering | Seven files in `.kiro/steering/`. Four are always included, three are included by file match (front matter `inclusion`). |
| Hooks | Seven entries in five files in `.kiro/hooks/`. Defined, execution not confirmed. See section 4. |
| MCP | `.kiro/settings/mcp.json` configures one server, `lineage-archive`, started with `scripts/mcp/lineage-mcp.ts`. That file is not in this branch, so the server has not been run from here. Not used. |
| Kiro Crew | Statements in `docs/DEVLOG.md` and the source ledger. See section 6. |
| Other Kiro features (Powers, custom agents, autopilot and so on) | Not used: the repository has no file that records them. |

## 2. Specs

Specs 01 to 03 were written before the code that touches them, in `e7b52cc` (2026-11-20
09:03). Spec 04 was written between `23637b5` and `0e05547` (2026-11-22 to 2026-11-23), and
spec 05 in `b8591ab` and `84393e6` (2026-11-24). Of the 189 task checkboxes in the five
`tasks.md` files, 13 are ticked: spec 04 task 8.1 and spec 05 tasks 0.4, 1.1 to 1.4 and 2.1
to 2.7.

| Spec | Purpose | Status in the files | What came out of it |
|---|---|---|---|
| 01 Terminal resurrection | One command engine for a web, SSH and telnet 1998 terminal (8 requirements, 24 tasks) | No status line, no approval recorded; 0 tasks ticked | `lib/text/width.ts` (task 1.1, in `ecc41d6`). The terminal in the mockup was built outside the task list under other file names (section 5). No SSH or telnet server exists in this branch. |
| 02 Lineage graph engine | One JSON file per business group, validator, graph, year snapshots, viewer (9 requirements, 29 tasks) | No status line, no approval recorded; 0 tasks ticked | `lib/types.ts`, `lib/lineage/dates.ts`, `data/groups/daewoo.json`, `data/verification/atlas-groups.json` (tasks 1.1, 1.2, 2.2, 2.3, in `ecc41d6`). Not in this branch: the JSON Schema, the validator, `graph.ts`, `snapshot.ts`, `scripts/verify-sources.ts`, `scripts/check-i18n.ts`. |
| 03 Grounded AI archivist | Answers only from archive records, each sentence cited, optional LLM behind a citation guard (6 requirements, 21 tasks) | No status line, no approval recorded; 0 tasks ticked | Nothing from its tasks. The mockup has five prepared answers in `lib/mock/archivist.ts`, with no LLM. |
| 04 Research ingest | Rules and gates for loading outside research files into `data/` (12 requirements, 36 tasks) | Requirements, design and tasks each carry a status line: approved by the product owner on 2026-11-23. Requirements and design were re-approved after the 08:55 amendment; the tasks file records its first approval. 1 task ticked (8.1). | The three spec files, `.kiro/steering/research-data.md` (`f1d7814`), the approval commits, and for task 8.1 `scripts/check-public-files.mjs` with `tests/check-public-files.test.ts` (`de03718`). `lib/ingest/` and `scripts/research/ingest.ts` do not exist, so nothing is loaded into `data/` through the ingest. |
| 05 Teammate port | Copy parts of the team repository's work in as new commits (18 requirements, 79 tasks) | Requirements, design and tasks each carry the status line "approved on 2026-11-24; port paused after group 2 on 2026-11-24; see docs/HANDOFF.md". 12 tasks ticked (0.4, 1.1 to 1.4, 2.1 to 2.7). | Group 1 (`5f8869d` to `b2eb693`): `lib/text/cp949.ts`, `lib/terminal/grid.ts`, `ansi.ts`, `format.ts`, `parser.ts`, the merge in `lib/text/width.ts`, five test files. Group 2 (`b4dd43d` to `effe472`): `lib/archive/archive-types.ts`, `repo.ts`, `summary.ts`, `citationsOf()` in `lib/archive/load.ts`, `tests/properties/citations.test.ts`. Groups 3 to 11 are not started. No screen imports the ported files; only tests do. |

Spec 04 shows the full loop in git order: requirements draft `23637b5`, revised and
approved `98bfdeb`, design draft `c06be81`, design approved `1bc8737`, tasks draft
`59c2b97`, re-approval after the amendment recorded in `0e05547`. Spec 05 follows the same
shape: draft `b8591ab`, approval `84393e6`.

A spec was also corrected by what the data work found. In `ecc41d6` the design of spec 02
replaced "retrospective sources first" with "contemporary sources first (corrected
2026-11-20)", because the first draft's premise about the archive search page was wrong
(`.kiro/specs/02-lineage-graph-engine/design.md`, "Decision: contemporary sources first").

## 3. Steering

| File | Inclusion | Rule it sets | Where the repository shows it applied |
|---|---|---|---|
| `journalism-grounding.md` | always | Every fact needs an accepted source; verify before writing; unverified means a gap | `docs/DEVLOG.md` entries 1, 3, 4 and 5 of 2026-11-20: a dead URL was not cited, `founder` stayed empty, Daewoo Motor's successor stayed a gap, a 31-word excerpt became a 29-word one. Also the 2026-11-23 08:55 decision below. |
| `product.md` | always | Version 1 is Daewoo only; no fabricated facts; core features work with the AI switched off | `data/groups/` holds one group file. |
| `tech.md` | always | Stack, static JSON data, local servers bound to `127.0.0.1` | `package.json`: `next dev -H 127.0.0.1 -p 3998`; data is `data/groups/daewoo.json`. |
| `structure.md` | always | Folder layout, kebab-case file names, no default exports in `lib/` | `lib/` has no `export default`; files such as `lib/mock/lineage-state.ts` follow the naming. The mockup's `lib/mock/` folder is not in the layout. |
| `research-data.md` | file match (`lib/ingest`, `scripts/research`, `data/**`, spec 04) | Exchange format, first-load gate, source classes, one DEVLOG line per load decision | `docs/DEVLOG.md` 2026-11-23, "Research ingest, D1 = option A": nothing is written to `data/` until verdicts arrive. |
| `retro-ux-accessibility.md` | file match (`components`, `app`, terminal code) | Palettes, keyboard use, `displayWidth()` for every column calculation | `lib/terminal/engine.ts` and `components/Terminal1998.tsx` use `displayWidth()` from `lib/text/width.ts`; `app/globals.css` has `prefers-reduced-motion` rules. Whether steering caused this is not recorded. |
| `multilingual-glossary.md` | file match (`data/groups`, `lib/i18n`, `lib/archivist`) | One term per concept in English, Korean, Japanese and Chinese | A case where it changed the work: not recorded. |

### One decision carried through every layer

On 2026-11-23 at 08:55 the product owner decided that citations of other outlets carry no
excerpt (`docs/DEVLOG.md`, "Other outlets carry no excerpt (08:55)"). The commits follow
the order steering, specs, data, screens, log, approval:

1. `346da03`: `journalism-grounding.md`, `research-data.md`, specs 02, 03 and 04 amended.
2. `4e42952`: `data/groups/daewoo.json`, the source ledger and both READMEs.
3. `a214ae9`: `lib/types.ts`, `components/Microfilm.tsx`, `lib/terminal/engine.ts`,
   `lib/mock/archivist.ts`. The label "Excerpt being verified" became "Archive summary".
4. `31e28ae`: the DEVLOG entry, with the affected IDs.
5. `0e05547`: the product owner's re-approval of spec 04, recorded in the status lines.

## 4. Hooks

Seven hook entries are defined in five files in `.kiro/hooks/`. None is confirmed to have
run. The repository records no hook run. Requirement 11.2 of
`.kiro/specs/04-research-ingest/requirements.md` says: "Before the Devpost text names a hook,
each hook entry in `.kiro/hooks` (seven entries in five files) SHALL be observed firing in a
Kiro session opened at `atlas-lineage/`, with the outcome logged in `docs/DEVLOG.md`." No such
log line exists. This page therefore lists the hooks only as defined, not as working.

| File | Entry | Trigger | Command | Script in this branch | Status |
|---|---|---|---|---|---|
| `check-i18n-parity.json` | Check i18n parity on save | PostFileSave | `npm run --silent check:i18n` | `scripts/check-i18n.ts`: no | defined, execution not confirmed |
| `guard-kiro-gitignore.json` | Block .gitignore edits that would hide .kiro | PreToolUse (write tools) | `node scripts/hooks/guard-gitignore.mjs` | no | defined, execution not confirmed |
| `guard-kiro-gitignore.json` | Re-check .gitignore after save | PostFileSave | `npm run --silent check:gitignore` | `scripts/check-gitignore.mjs`: no | defined, execution not confirmed |
| `public-file-guard.json` | Warn when internal material is created in the repository | PostFileCreate | `npm run --silent check:public` | `scripts/check-public-files.mjs`: yes | defined, execution not confirmed |
| `public-file-guard.json` | Warn when internal material is saved in the repository | PostFileSave | `npm run --silent check:public` | yes | defined, execution not confirmed |
| `validate-lineage-json.json` | Validate lineage JSON on save | PostFileSave | `npm run --silent validate:data` | `scripts/validate-data.ts`: no | defined, execution not confirmed |
| `validate-research-ingest.json` | Validate research ingest on save | PostFileSave | `npm run --silent validate:research` | `scripts/research/ingest.ts`: no | defined, execution not confirmed |

What the repository records about running them:

- Kiro Crew does not run project hooks: `docs/DEVLOG.md` ("Hook observation") cites the Kiro
  Crew documentation as saying its file triggers never fire. In a Kiro Crew session on
  2026-11-24 neither `public-file-guard` trigger fired.
- One non-interactive Kiro CLI launch on 2026-11-24 did not show the two `public-file-guard`
  entries firing (`docs/DEVLOG.md`, commit `00e21b5`). The entry says this does not show
  whether the hooks were loaded.
- The check in the Kiro IDE is handed to a teammate with steps in `docs/HANDOFF.md`. Until a
  DEVLOG line records a firing, this table does not change.
- Only `npm run check:public` has a script in this branch. It was run by hand and exits 1 on
  a probe file (`docs/DEVLOG.md`).

## 5. Spec-driven development and conversational building

The repository does not hold the prompts, so "conversational" below means: built without a
task from a `tasks.md` file. How each part was prompted is not recorded. No part was built
twice with both approaches, so the table compares different areas, not a controlled test.

| Area | Approach | Evidence | Outcome |
|---|---|---|---|
| Source and grounding rules | Spec and steering first | `e7b52cc` (steering) precedes `ecc41d6` (data); DEVLOG entries 1 to 7 | DEVLOG records seven items the rules caught or settled. Entry 1 states what would have shipped without the rule; that is the log's own statement. |
| Daewoo data file | Spec 02 data tasks plus steering | `ecc41d6` creates `daewoo.json` and the ledger; spec 02 design corrected in the same commit | File exists (counts in `README.md`). Task boxes were not ticked. `scripts/verify-sources.ts` is not in this branch, so no mechanical source check ran. |
| Clickable mockup: terminal, graph, microfilm viewer, demo archivist | Conversational, outside the task list | `55b3613` and `702f80f` (2026-11-20 10:35 and 10:55); file names differ from the specs (`lib/terminal/engine.ts`, not `parser.ts` and `commands.ts`; `components/Terminal1998.tsx`, not `WebTerminal.tsx`; `lib/mock/`, not `lib/archivist/`); `docs/mockup/README.md` calls it "Not the full build" | Per `README.md` and `docs/mockup/README.md`: terminal commands, graph with year slider, viewer and demo archivist. No SSH, telnet or live AI. The mockup commits carry no tests. |
| Source-rule change of 2026-11-23 | Steering and specs first, then data and screens | Section 3, five commits | One rule change reached rules, specs, data, screens and the log in a fixed order. |
| Research ingest | Spec only, through approval | `23637b5` to `0e05547` | Approved requirements, design and tasks. No ingest code. |
| Public-file guard | Spec 04 requirement 10 and task 8.1, then the script | `de03718` adds the script and its 32 tests; task 8.1 ticked | `npm run check:public` exists and its tests pass. |
| Teammate port, groups 1 and 2 | Spec 05, then port commits, adaptation commits and tests | `5f8869d` to `effe472` | 12 tasks ticked; 71 tests added (`npm test` on 2026-11-24: 7 test files, 103 tests passed, against 32 in 1 file before the port). |
| Tests | Specified in specs 01 to 05; written for the guard and the ported text and archive layers | Designs of specs 01 to 05 list correctness properties; `tests/` holds 7 test files | The BBS tests, the snapshot tests of the commands and the validator tests are not in this branch. |

What the table supports: the rules and the data followed specs and steering, and the
mockup did not follow the task lists. It does not show which approach produced fewer
errors in code: the tests cover the guard and the ported text and archive layers, and the
mockup code has no tests and no error log of its own.

## 6. Kiro Crew

The repository records the following and no more.

- The product owner states that the commits in this repository were made in Kiro Crew work
  windows (`docs/DEVLOG.md`, "2026-11-24: product owner statement"). That is the product
  owner's statement; the repository does not show how any file was written. No commit message
  mentions Kiro Crew.
- The baseline run of 2026-11-24 was made in a separate Kiro Crew work window, not the one
  that wrote the tests (`docs/DEVLOG.md`, "spec 05 port, step 0").
- The source ledger's open items say hooks and steering were not seen to run in the Kiro
  Crew session in which that note was written, and that they should be checked in a Kiro
  session opened at the repository root (`data/notes/daewoo-source-ledger.md`).

## 7. How decisions are logged

`docs/DEVLOG.md` is the decision log. Each 2026-11-20 entry names what happened, the rule
or decision involved and the result. The 2026-11-23 section lists the product owner's
decisions with the files they changed and the affected IDs, and marks earlier decisions as
superseded in place (for example the excerpt rule). The 2026-11-24 sections record the spec
05 approval, the baseline run, the hook observations and one entry per port group.
`research-data.md` requires one DEVLOG line for every load decision and every change to the
first-load gate.

## 8. Not done yet

- 176 of the 189 spec tasks are unticked. Files that exist for specs 01, 02 and 04 are listed
  in section 2. Spec 03 has none. Spec 05 groups 3 to 11 are not started.
- `tests/` holds 7 test files and 103 tests (the guard, the CP949 width rule, the grid, the
  ANSI writer, the parser, the citation view). The BBS and the command tests are not in this
  branch.
- No hook has been seen to run (section 4). Five of the six scripts that the hooks call are
  not in this branch.
- No SSH or telnet server and no live AI archivist (`README.md`, "Not included yet").
- The `lineage-archive` MCP server named in `.kiro/settings/mcp.json` is not in this branch.
- `scripts/verify-sources.ts` and `scripts/validate-data.ts` are not in this branch, so no
  script checks the data against the rules. Source checks so far used
  `scripts/research/fetch-articles.ts` and a person reading the articles
  (`data/notes/daewoo-source-ledger.md`).
- Specs 01 to 03 carry no approval line.

## 9. Team and roles

By GitHub account only. A commit belongs to an account when its author address is that
account's GitHub noreply address, or when the GitHub commits API for the team repository's
`main` returned that account as the author (read on 2026-11-24). Where a commit's author
address does not link to an account, the page says so and prints no address. The repository
does not show who wrote a steering or hook file, so those are "committed in" a commit, not
"written by". Decisions are recorded in `docs/DEVLOG.md` as the product owner's; the file does
not name an account for them.

### seunghow

Of the 38 commits up to `effe472`, 35 are authored by `seunghow` and 3 (the port commits) by
`gkfla2020-bit`; `seunghow` committed all 38 (checked with `git log` on the noreply
addresses). The handoff commits after `effe472` are authored and committed by `seunghow`.

| Kind | Path | Commit | What the repository shows |
|---|---|---|---|
| Specs 01 to 03 | `.kiro/specs/01-terminal-resurrection/`, `02-lineage-graph-engine/`, `03-grounded-ai-archivist/` | `e7b52cc` | Authored the commit that added the three specs |
| Spec 04 | `.kiro/specs/04-research-ingest/requirements.md`, `design.md`, `tasks.md` | `23637b5`, `c06be81`, `59c2b97` | Authored the commits that added the files; approvals recorded in `98bfdeb`, `1bc8737`, `0e05547` |
| Spec 05 | `.kiro/specs/05-teammate-port/requirements.md`, `design.md`, `tasks.md` | `b8591ab`, `84393e6` | Authored the commit that added the files and the one that recorded the approval |
| Steering | `.kiro/steering/journalism-grounding.md`, `product.md`, `tech.md`, `structure.md`, `retro-ux-accessibility.md`, `multilingual-glossary.md` | `e7b52cc` | Committed in `e7b52cc`; later edits to `journalism-grounding.md` in `3b88ff1`, `1bc8737`, `346da03` and to `product.md` in `3b88ff1` |
| Steering | `.kiro/steering/research-data.md` | `f1d7814` | Committed in `f1d7814`; edited in `3b88ff1`, `1bc8737`, `346da03` |
| Hooks | `.kiro/hooks/check-i18n-parity.json`, `guard-kiro-gitignore.json`, `validate-lineage-json.json` | `e7b52cc` | Committed in `e7b52cc` |
| Hooks | `.kiro/hooks/public-file-guard.json`, `validate-research-ingest.json` | `ccb60d7` | Committed in `ccb60d7` |
| MCP settings | `.kiro/settings/mcp.json` | `e7b52cc` | Committed in `e7b52cc` |
| Decisions | `docs/DEVLOG.md`, section "2026-11-23: product owner decisions" | `3b88ff1`, `1bc8737`, `31e28ae`, `0e05547` | Recorded in `docs/DEVLOG.md` in those commits; the 08:55 decision's other changes are in `346da03`, `4e42952`, `a214ae9` |
| Decisions | `docs/DEVLOG.md`, sections "2026-11-24: product owner statement" and "spec 05 port" | `84393e6`, `6f54ac2`, `00e21b5`, `b2eb693`, `effe472` | Recorded in `docs/DEVLOG.md` in those commits |
| Decisions | `docs/DEVLOG.md`, section "2026-11-24: handoff to the team" (priority change, review decisions, checks) | `d9d1ffa` and the commit after it | Recorded in `docs/DEVLOG.md` in `d9d1ffa`; the commit after it corrects the README and two pages and adds no decision line |
| Data | `data/groups/daewoo.json`, `data/notes/daewoo-source-ledger.md`, `lib/lineage/dates.ts`, `lib/types.ts` | `ecc41d6` | Committed in `ecc41d6` |
| Mockup | `components/`, `lib/terminal/engine.ts`, `lib/mock/`, `docs/mockup/` | `55b3613`, `702f80f` | Authored the commits that added them |
| Public-file guard | `scripts/check-public-files.mjs`, `tests/check-public-files.test.ts` | `de03718` | Authored the commit that added them |
| Port adaptations | `lib/archive/archive-types.ts`, `repo.ts`, `summary.ts`, `load.ts`; `tests/terminal/width.test.ts`; `tests/properties/citations.test.ts` | `3209492`, `9c5b7d5`, `0c446fd`, `21a1a3a`, `7b6c807` | Authored the commits that changed or added them |
| Documents | `docs/KIRO_USAGE.md`, `README.md`, `docs/HANDOFF.md` | `e7cfe1b`, `91d2742`, `6f54ac2`, `a454d9b` (README), `fc067a0` (KIRO_USAGE), `d9d1ffa` (HANDOFF), and the commit after it | Authored the commits that added or changed them |

On the team repository's `main`, the GitHub commits API returns `seunghow` as author and
committer of four commits (checked on 2026-11-24 with `gh api`, and in `git log` the four share
one author address). Paths are from `git show --stat` of each commit on `main`:

| Commit on `main` | Author date | Folders and files it touched on `main` | GitHub shows |
|---|---|---|---|
| `7ddeaab` | 2026-11-20 | `.kiro/specs`, `.kiro/steering`, `.kiro/hooks`, `.kiro/settings`, `.gitattributes`, `.gitignore`, `LICENSE`, `docs/DEVLOG.md` (23 files) | `seunghow` as the author |
| `421275c` | 2026-11-20 | `data/groups`, `data/notes`, `data/verification`, `lib/lineage`, `lib/sources`, `lib/text`, `lib/types.ts`, `scripts/research`, `.kiro/specs`, `docs/DEVLOG.md`, `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.gitignore`, `LICENSE` (19 files) | `seunghow` as the author |
| `518047c` | 2026-11-20 | `app/`, `components/`, `docs/mockup/`, `lib/archive/load.ts`, `lib/mock/`, `lib/terminal/engine.ts`, `next.config.ts` (28 files) | `seunghow` as the author |
| `01faeae` | 2026-11-20 | `app/`, `components/`, `data/groups/`, `docs/mockup/`, `lib/mock/`, `lib/terminal/`, `README.md` (25 files) | `seunghow` as the author |

They are the earlier versions of this branch's first four commits (`e7b52cc`, `ecc41d6`,
`55b3613`, `702f80f`): same subjects and same author dates (checked with `git log`), and no
other commit on `main` has an earlier author date.

### gkfla2020-bit

Owner of the team repository on GitHub (the repository path is `gkfla2020-bit/atlas-lineage`).
On `main`, the commits API returned `gkfla2020-bit` as author of 27 commits (all 27 are in
the table):

| Kind | Paths touched | Commits on `main` |
|---|---|---|
| License and first files | `LICENSE` | `68f3c80`, `dd4a4fb` |
| Merge of the handoff mockup | `.gitattributes`, `.gitignore`, `.kiro/hooks`, `.kiro/settings`, `.kiro/specs`, `.kiro/steering`, `LICENSE`, `README.md` | `da71112` (a merge commit) |
| Terminal text layer, canvas renderer, commands, dial-up stream | `lib/terminal/`, `lib/text/`, `components/Terminal1998.tsx`, `tests/terminal/` | `62e2c55`, `f70aadc`, `834c774`, `bfc7fa5`, `6ec650f`, `832b54c` |
| BBS (SSH and telnet) | `backend/bbs/`, `tests/bbs/`, `lib/terminal/` | `d178259`, `92e2546` |
| Archive layer, validator, data scripts | `lib/archive/`, `data/groups/`, `scripts/validate-data.ts`, `scripts/migrate-sources.ts`, `tests/data/` | `0de2942` |
| US comparison data | `data/global/`, `tools/collect-sec.ts`, `docs/source-access-check.md` | `2b16e24`, `b80ed4e`, `b97d204` |
| Graph and 2026 dashboard | `lib/graph/`, `components/Dashboard2026.tsx`, `components/dash/`, `components/MorphOverlay.tsx`, `tests/graph/` | `fa9d8fb`, `7af840e`, `7fcfe33`, `d003def` |
| Review tool | `lib/archive/`, `lib/graph/`, `lib/terminal/`, `package.json`, `scripts/validate-data.ts` | `b6c79d0` |
| MCP server | `scripts/mcp/lineage-mcp.ts`, `.kiro/settings/`, `tests/tools/` | `c4dc07d` |
| Scripts and hooks | `scripts/check-no-private.mjs`, `scripts/check-gitignore.mjs`, `scripts/check-i18n.ts`, `scripts/hooks/`, `scripts/lib/`, `.kiro/hooks` | `7f05618`, `c7f7bd8` |
| Specs, steering, documents | `.kiro/specs`, `.kiro/steering`, `.kiro/hooks`, `README.md`, `docs/DEVLOG.md`, `docs/DEMO.md`, `docs/screens/` | `8e53b20`, `2733787`, `7735632`, `a78df27` |

In this branch, `gkfla2020-bit` is the author of three port commits (the committer is
`seunghow`): `5f8869d` (`lib/terminal/ansi.ts`, `format.ts`, `grid.ts`, `parser.ts`,
`lib/text/cp949.ts`, `tests/terminal/ansi.test.ts`, `cp949.test.ts`, `grid.test.ts`,
`parser.test.ts`), `463dafc` (`lib/text/width.ts`) and `b4dd43d` (`lib/archive/archive-types.ts`,
`repo.ts`, `summary.ts`). The commit messages name the team repository commits the files were
copied from.

### Other accounts

- Commits not linked to an account: none in this branch. On `main`, 2 commits (`68f3c80`,
  `dd4a4fb`) were committed through the GitHub web interface; the API returned
  `gkfla2020-bit` as their author.
