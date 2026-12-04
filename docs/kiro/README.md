# How Kiro shaped ATLAS Lineage

This page maps each Kiro feature used in this repository to the file that proves it and the
problem it caught. Every claim points to a committed file or a log entry in
[`docs/DEVLOG.md`](../DEVLOG.md). Nothing here is a claim without a file behind it.

## At a glance

| Kiro feature | In this repository | Count |
|---|---|---|
| Specs (requirements, design, tasks) | `.kiro/specs/01-terminal-resurrection`, `02-lineage-graph-engine`, `03-grounded-ai-archivist`, `04-research-ingest`, `04-terminal-to-dashboard-continuity`, `05-teammate-port`, `06-terminal-object`, `07-pc-tongsin-screen`, `08-2026-3d-world` | 9 specs |
| Steering | `.kiro/steering/*.md` (4 always on: `journalism-grounding`, `product`, `structure`, `tech`; 5 loaded by file match) | 9 files |
| Agent hooks | `.kiro/hooks/*.json` (11 after a file is saved or created, 2 before a tool runs) | 13 hooks in 10 files |
| MCP | `.kiro/settings/mcp.json` → `scripts/mcp/lineage-mcp.ts` | 1 server, 6 tools (5 auto-approved, read-only) |
| Property-based testing | `fast-check` in `tests/terminal/{cp949,parser}.test.ts`, `tests/bbs/transport.test.ts`, `tests/properties/citations.test.ts`, `tests/archivist/{compiler-properties,guard,contract}.test.ts` | 7 files |
| Config guard | `tests/tools/kiro-config.test.ts`, `tests/tools/kiro-ignore.test.ts`: every hook target, hook matcher and steering pattern must match a real file; `.gitignore` must not hide `.kiro` | 2 files |

## Where the nine specs stand (2026-12-04)

A judge reading `.kiro/specs/` should be able to tell finished work from work that was decided
against. Every task list uses the same marks: `[x]` built and checked in this repository, `[~]`
built differently or only in part (the line says how), `[-]` not built on purpose (the line says
why), `[ ]` open and owned by someone. No box is left `[ ]` without saying who owns it.

| Spec | State |
|---|---|
| 01 Terminal Resurrection | Built. Public SSH/telnet exposure is undecided (issue #1); the BBS stays on loopback. |
| 02 Lineage Graph Engine | Built; the validator lives in `scripts/validate-data.ts` and the graph in `lib/graph/`. No randomised check of year-order monotonicity. |
| 03 Grounded AI Archivist | Built and live at `/api/ask`; the panel itself was not re-checked in a browser. |
| 04 Research Ingest | **Deferred, outside the submission scope.** Only the two guards are built (`scripts/check-public-files.mjs`, `scripts/check-gitignore.mjs` + its hook). The rest is design material the decision was made from. |
| 04 Terminal to Dashboard Continuity | Done; merged as PR #68. |
| 05 Teammate Port | The port landed as a branch merge rather than task by task. 37 boxes checked, 29 built differently, 13 not built on purpose (records that can no longer be produced, BBS hardening for a port that stays on loopback, a person's approval, and the BBS limit numbers). |
| 06 Terminal Object | Done; an SSH screen capture next to the VER 3 capture was not taken. |
| 07 PC Tongsin Screen | Done; converting the STORY and TUI boxes to line characters is left as a later change. |
| 08 2026 3D World | Written on 2026-12-04 after the build, from the code and tests. 18 tasks proven by tests, 13 checked in a browser only, 1 not built on purpose (no tower collapse), 2 open: an automated tag-overlap check and the ~4 s first-click stall without a graphics card. |

Two folders carry the number 04. `04-research-ingest` took it on 2026-11-23 and is the deferred
one; `04-terminal-to-dashboard-continuity` was written on 2026-11-29 and kept 04 because it
continues spec 01's terminal into the 2026 view. Neither folder is renamed, so that the links
from `docs/DEMO.md`, `docs/worklog/` and the `fileMatchPattern` of
`.kiro/steering/research-data.md` keep working; each `tasks.md` says the same thing at the top.

## Specs: requirements first, then code

Each spec has `requirements.md`, `design.md` and `tasks.md`.

- **01 Terminal Resurrection.** One command engine serves the browser, SSH and telnet.
- **02 Lineage Graph Engine.** One JSON file per business group becomes a time-aware succession
  graph; the graph view, the terminal tree and the archivist read the same engine output.
- **03 Grounded AI Archivist.** Answers only from the verified archive; a language model may word
  the answer, but a citation guard drops any sentence without a source or with a number the records
  do not contain. Revised on 2026-11-30 for a serverless endpoint (Requirement 7 and the design
  revision); `tasks.md` records what was run, including a live call that showed the model rejects a
  `temperature` setting, and the live evaluation (15 of 15 questions as expected).
- **04 Terminal to Dashboard Continuity.** Carries the company a visitor looked up in the terminal
  into the 2026 explorer. The spec compared three state-transfer designs, kept resolution in the
  isomorphic terminal engine, and added a pure graph-focus mapper. Eight focused tests and the
  full 251-test verification passed; desktop, U.S., no-context and narrow-screen paths were run
  against the real app. See `docs/worklog/2026-11/2026-11-30-terminal-dashboard-continuity.md`.

- **06 Terminal Object.** The status line and the function-key row are characters in the 80×25
  grid drawn by the engine, so the browser, SSH and telnet show the same screen; the web adds only
  the monitor around it. Chosen from three directions of a design study against the judging
  criteria.
- **07 PC Tongsin Screen.** The screen of the 1990s Korean online services, from reference
  screenshots the product owner supplied: DOS blue with light text, numbered menus in boxes drawn
  with KS X 1001 line characters, a title bar and a command hint line, and DOS Hangul bitmap type.

What the specs decided before any code existed (examples from `docs/DEVLOG.md`):

- The year slider runs 1998–2026, not the 1998–2024 range in the first brief, because a verified
  August 2026 law would otherwise be hidden (spec 02, decision "year range").
- `TRACE <n>` means "a group with n affiliates"; the old per-company number moved to `LINEAGE #n`.

## Steering: rules the agent had to follow every time

`journalism-grounding.md` (always on) is the rule set that turned out to matter most:
never cite a URL that was not fetched, never infer a successor from general knowledge, and
person roles follow the source. Problems it caught during data work (DEVLOG, 2026-11-20):

| What happened | Rule that caught it | Result |
|---|---|---|
| Two search-result URLs on en.sedaily.com answered 404 when fetched | Rule 2: never cite an unfetched URL | The only source for one company was dropped instead of shipping a broken citation |
| The brief called Kim Woo-choong the "founder"; every verified article says "the late Chairman" | Rule 4: roles follow the source | `founder` stays empty (a recorded gap); `chairman` is recorded with evidence |
| Daewoo Motor → GM Korea is common knowledge, but no fetched article states the link | Rule 3: never infer a successor | The graph shows no edge; the archivist says the successor is not verified yet |
| The best KDB sentence was 31 words | 30-word excerpt rule (validator code `EXCERPT_LENGTH`) | A verbatim 29-word substring is stored |

File-matched steering (`retro-ux-accessibility.md`, `multilingual-glossary.md`,
`us-corpus-sources.md`, `design-copy-rules.md`) loads only when matching files are open, so the context
stays small. `design-copy-rules.md` covers screen copy: event-and-year outcome labels, separate filing and
event dates for SEC documents, no claims about the organization beyond the README.

## Hooks: checks that run without being asked

| Hook (file) | Trigger | What it runs |
|---|---|---|
| Typecheck UI and engine code (`typecheck-ui-on-save`) | save in `frontend/components`, `frontend/app`, `lib` | `npm run typecheck` |
| Validate lineage JSON (`validate-lineage-json`) | save `data/groups/*.json` | `npm run validate:data` (time order, cycles, mandatory sources, gaps) |
| Validate US corpus (`validate-us-corpus`) | save `data/global/*.json` | `npm run validate:data` |
| Check i18n parity (`check-i18n-parity`) | save `data/groups/*.json` | `npm run check:i18n` |
| Terminal and BBS tests (`test-terminal-transports`) | save in `lib/terminal`, `backend/bbs` | `vitest run tests/terminal tests/bbs` |
| Archivist tests (`test-archivist-on-save`) | save in `lib/archivist`, `backend/api` | `vitest run tests/archivist` |
| Validate research ingest (`validate-research-ingest`) | save `scripts/research/ingest*.ts` | `npm run validate:research` (a stub while spec 04 is deferred) |
| Block `.gitignore` edits that hide `.kiro` (`guard-kiro-gitignore`) | before a write tool; save of `.gitignore` | `scripts/hooks/guard-gitignore.mjs`; `npm run check:gitignore` |
| Block private research (`guard-private-research`) | before a shell command; save | `scripts/check-no-private.mjs`; `npm run check:private` |
| Public-file guard (`public-file-guard`) | create or save of internal material | `npm run check:public` |

**What is confirmed and what is not.** The commands each hook runs are executed by `npm run verify` and by CI
on every pull request, and `tests/tools/kiro-config.test.ts` fails if a hook's target or matcher stops matching a
real file. That the Kiro IDE itself fires these hooks was **not observed** in two probes (Kiro Crew and Kiro CLI
3.1.0, see `docs/DEVLOG.md`); the open item is listed in spec 05 task 8.3. The checklist for capturing it is
[`docs/kiro/evidence/README.md`](evidence/README.md), and the prepared Kiro run of a real spec task list is
[`docs/kiro/runs/01-bbs-hardening.md`](runs/01-bbs-hardening.md) (prepared, not yet run).

## MCP: the archive as a tool for the agent

`lineage-archive` exposes six tools: `validate_lineage`, `search_archive`, `trace_affiliate`,
`list_gaps` and `check_i18n` (auto-approved, read-only) and `run_terminal_command` (asks first). It serves public data only, because MCP
output enters the agent's context and the private research notes must not leave their folder.
The same terminal command engine answers through MCP, the browser, SSH and telnet.

## Property-based testing

`fast-check` properties cover the parts where typed or wide-character input could break the screen, and the parts where a model answer must never show an uncited sentence:

| Property | File |
|---|---|
| `parse` and `runCommand` never throw on any input | `tests/terminal/parser.test.ts` |
| Every wrapped line fits the requested width (CP949 two-cell Hangul) | `tests/terminal/cp949.test.ts` |
| Any typed text followed by Enter gives the same screen over the transports | `tests/bbs/transport.test.ts` |
| Any model draft is rejected or every sentence carries a supplied fact id and only grounded numbers (500 random drafts) | `tests/archivist/guard.test.ts` |
| Every compiler answer cites a source that resolves to an archive event, and unknown subjects are not answered | `tests/archivist/compiler-properties.test.ts` |
| Request validation never throws and every error has a status | `tests/archivist/contract.test.ts` |
| Citations derived from events match the stored sources | `tests/properties/citations.test.ts` |

## Bugs found by tests

- The Blockbuster and Kodak Chapter 11 quotes first stopped before the words "voluntary
  petitions", so they did not prove the filing. A test caught it (DEVLOG, 2026-11-23); the quotes
  were lengthened (still at most 200 characters).
- Over SSH and telnet, a command that arrived in one packet while a page was open lost every
  letter but the first (`BYE` became `B`). The longer WHOIS output made a live BBS test hit it. The
  fix is in `backend/bbs/connection.ts` and a regression test fails without it.

Counts of Kiro specs, hooks and steering above come from the files in `.kiro/`.

## Design iterations on the 2026 arrival and the terminal (2026-11-30)

PRs #97, #104, #105, #107, #109, #110, #112 and #113 (#111 closed), deployed as `bac6234`. The
dated account is `docs/worklog/2026-11/2026-11-30-arrival-versions-and-terminal-trim.md`.

| Problem | How the Kiro setup handled it | File that proves it |
|---|---|---|
| The screens looked machine-made | The tells were counted before anything was changed: 163 boxed panels, 58 gradients, 68 cyan uses, 80 glows, 32 sub-12px texts, 14 letter-spaced kickers. The fix followed the steering palettes (`retro-ux-accessibility.md`: amber `#FFB000` on `#120C00` for 1998, accent `#7D97F0` for 2026) | `docs/design/botanical-lineage/v8/floor-interior-and-tone-study.html`, `frontend/components/botanical/ink-tone.css` |
| Bold redesigns were risky to try on the live screens | Each design shipped as a version behind `?ver=1-4` / `?term=1-2`. Visitors see only the latest version, so versions could be compared side by side and rewritten freely | `frontend/components/Modern2026.tsx`, `frontend/components/Terminal1998.tsx` |
| Every UI PR needs before/after evidence, and `design-copy-rules.md` rule 7 forbids hand-edited captures | `scripts/shot.ts` was fixed to start `next dev frontend` and to reuse a running server from its lock. Each UI PR body embeds its `npm run shot` captures | `scripts/shot.ts`, `docs/design/*/v*/after/` |
| A floor room or reading room may show a verbatim excerpt only where `journalism-grounding.md` allows it | One function decides this for every screen: non-wire Seoul Economic Daily articles and SEC filings only | `lib/terminal/reading.ts` (`isQuotable`), `tests/terminal-reading.test.ts` |
| The case card said "verified 2026-10" for a record's as-of date | `journalism-grounding.md` ("The `verified` field") says an opened page is not a verified one. The label became "as of" | `frontend/components/CaseStory.tsx` (PR #112) |
| The world map had to stay readable at 102 lots, with names that never collide | The layout, label sides, camera and floors are pure functions with tests, outside the React components | `lib/botanical/{world,room,city,timecity}.ts`; 22 tests in `tests/botanical/{world,room,city,timecity}.test.ts` |
| SIGNAL and the TO 2026 morph had outlived their role | The decision came from evidence. `docs/DEMO.md` already skipped SIGNAL, and a capture showed the morph collapsing into one cyan block on the VER 4 world. Both were removed (+243 -1024 lines); the only unique part, the 1998 phone ring, was kept | `frontend/components/DialRing.tsx`, PR #112 |
| The stacked PR #113 got no CI, because the workflow runs only for PRs into `main` | The same workflow was started by `workflow_dispatch` on the branch, and ran again after the base moved to `main` | `.github/workflows/ci.yml`; runs 46395309929 and 46396176165 |

## Answers to the write-up questions in the Official Rules

The Kiroween 2026 rules ask eight questions about Kiro use. Each answer below either points to a
section of this page or states the fact once.

| Question | Answer |
|---|---|
| Kiro IDE, CLI, Web, Crew: how did they differ? | Most work ran in Kiro Crew sessions. Kiro CLI 3.1.0 was used once, for a hook probe. The difference that mattered: the `.kiro/hooks` file triggers fired in neither the Crew session nor the non-interactive CLI run (DEVLOG, 2026-11-24, "Hook observation"). The same checks therefore also run as `npm run verify` and in CI, so they never depend on one surface. |
| Custom agents | None were written for this repository. The Crew sessions used Kiro Crew's built-in agent, with this repository's steering and specs as its context. |
| Agent hooks | See "Hooks" above: 13 hooks in 10 files, each backed by an npm script and guarded by `tests/tools/kiro-config.test.ts`. |
| Spec-driven development vs vibe coding | See "Specs" above and the contrast below. |
| Steering | See "Steering" above. The strategy that made the biggest difference: every always-on rule that can fail is also a validator code or a test (`quote-over-200`, `wire-excerpt`, `no-sources`, `crosscheck-quote` in `scripts/validate-data.ts`), so the rule is enforced as well as read. |
| MCP | See "MCP" above. |
| Property-based testing | See "Property-based testing" and "Bugs found by tests" above. |
| Kiro powers | Not used. No power was installed for this project. |

### Spec-driven work compared with iterating on screens

Both ways of working ran in this repository, and the record shows what each cost.

- **With a spec** (04 continuity, 05 BBS port, 06 terminal object, 07 PC tongsin screen):
  - The designs were compared before any code was written. Spec 04 compared three state-transfer designs and kept resolution in the isomorphic engine; spec 06 chose one of three directions of a design study.
  - Each task names the test that proves it. The spec 05 tasks 5.2–5.9 landed with their property tests P2 and P3 (DEVLOG, 2026-11-30).
  - Nothing built from these specs was later removed.
- **Without a spec** (the 2026 arrival and terminal screens, 2026-11-29 to 2026-11-30):
  - The work went through HTML studies (`docs/design/botanical-lineage/v4`–`v9`) and a version switch (`?ver=`, `?term=`), which was the right way to find a visual direction fast.
  - It also built two things that were removed a day later: the SIGNAL view and the TO 2026 glyph morph (PR #112, +243 / -1024 lines). No written requirement had asked what they were for, and the judge path in `docs/DEMO.md` had already stopped using them.
- **What changed as a result:** the next terminal changes went through a spec first (specs 06 and 07 state the requirements, the decision record and the tests in their task lists before any code).

## Reproduce

```
npm ci
npm run verify      # typecheck, tests, data validation, i18n, .gitignore guard, private-material check, build
npm run dev         # http://127.0.0.1:3998
```

## Video 0:45–1:15

The demo segment "spec and Crew → a real block → the screen result once" is in
[docs/DEMO.md](../DEMO.md#video-045115-spec-and-crew--a-real-block--the-screen-result-once).
`npx tsx scripts/demo-blocked.ts` reruns the block: the validator that the
`validate-lineage-json` hook calls refuses a pasted wire excerpt (`wire-excerpt`) and an
unsourced event (`no-sources`) on a copy of the data in memory, and passes the archive itself.
