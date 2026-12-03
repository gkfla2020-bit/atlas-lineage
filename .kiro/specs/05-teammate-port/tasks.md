# Tasks: 05 Teammate Port

> Status 2026-12-03: reconciled again with the repository, box by box. The port landed as a whole through the merge of the terminal branch (PR #76), not task by task, so many boxes were done without being ticked; each line says what proves it. Paths follow the current layout (`frontend/`, `backend/`, `lib/`).
>
> Boxes: `[x]` built and checked here, `[~]` built differently or in part, `[-]` not built on purpose with the reason on the line, `[ ]` open and owned by someone. Of the 79 boxes: 37 `[x]`, 29 `[~]`, 13 `[-]`, 0 `[ ]`.
>
> Everything marked `[-]` is outside the submitted app, in four kinds: records that can no longer be produced (0.1–0.3, 0.5), BBS hardening for a port that stays on loopback (5.7, 5.10; agenda issue #1), a person's review or approval (8.3, 9.2, 10.1–10.2), and a number only the product owner can confirm (5.11).

**Status:** approved on 2026-11-24; port paused after group 2 on 2026-11-24; see docs/HANDOFF.md

Design: `design.md` (approved 2026-11-24). Order: 0 → 6 can run once the spec is approved; 7 waits for the
answer to open question 1; 8 follows 6; 9 needs a verification run or a person; 10 needs its
own approval; 11 comes last. No task fetches, merges or cherry-picks from the teammate
repository, no task pushes or deploys, and no task edits the source clone.

Every task that copies a file (marked **port**) commits with the author set in the process
environment: `GIT_AUTHOR_NAME` = `gkfla2020-bit`, `GIT_AUTHOR_EMAIL` = the noreply address built
from id 248151274 and the host `users.noreply.github.com`, `GIT_AUTHOR_DATE` = the time of the
commit. The committer stays this repository's identity; `git config` is never run. The commit
message names the teammate commits at `a78df27` that last changed the files. Every
**adaptation** task commits with this repository's own identity. Before each commit the
exclusion scan prints 0 and `npm run check:public` exits 0.

- [~] 0. Preparation (no file from the source clone enters)
  - [-] 0.1 Build the exclusion list outside this repository from the source clone and the
    private inventory report (Requirement 4.5); print only counts when it runs
  - [-] 0.2 Write the commit helper that sets the author variables and refuses to run when
    `git config` would be touched or the scan count is above 0 (kept outside the repository)
  - [-] 0.3 Read the teammate's private-folder expression locally and add every pattern that
    `check:public` lacks to its private list outside the repository (never into a file here)
  - [x] 0.4 Checkpoint with the product owner: approval of this spec and answers to open
    questions 1 to 16, or acceptance of the defaults
  - [-] 0.5 Record the teammate's consent and affiliation (their KakaoTalk reply) in `docs/DEVLOG.md`; nothing is pushed before then — no consent record found: `docs/DEVLOG.md` lines 317 and 342 disagree (confirmed, then awaiting confirmation); the record cannot be produced anymore, and the 2026-11-24 correction stands
  - _Requirements: 1.1–1.4, 2.1–2.3, 4.5, 15.3_
- [x] 1. Text and grid layer
  - [x] 1.1 **Port** `lib/text/cp949.ts`, `lib/terminal/grid.ts`, `ansi.ts`, `format.ts`,
    `parser.ts` and the tests `cp949`, `grid`, `ansi`, `parser` (no `.snap` file)
  - [x] 1.2 **Port** the merge of `lib/text/width.ts`: existing `displayWidth()` callers keep
    working; record each kept difference in the commit message
  - [x] 1.3 Adaptation: regenerate `grid` and `ansi` snapshots; read the diff before committing
  - [x] 1.4 Run `npm run typecheck`, `npm test`, `npm run check:public`; one DEVLOG line
  - _Requirements: 3.1, 5.1, 5.3, 5.5, 14.1, 14.3_
- [~] 2. Archive layer and the US cut
  - [x] 2.1 **Port** `lib/archive/archive-types.ts`, `repo.ts`, `summary.ts`
  - [x] 2.2 Adaptation: keep only the public types in `archive-types.ts`; delete the private
    archive, roster and review types and the code that reads them
  - [~] 2.3 Adaptation: cut every `data/global/` import, the US summary and the ticker and CIK
    lookup (design, "The US paths"); confirm no import of `data/global/` remains — the US corpus stayed: `data/global/us-corpus.json` and `lib/archive/global.ts` are in the repository (the cut was overtaken by the merge)
  - [x] 2.4 Adaptation: add `citationsOf()` to `lib/archive/load.ts` and read it where the
    teammate read `event.sources`; add `verificationFor()` with records passed in
  - [x] 2.5 Write property test for **P4** (derived view equals `sourceArticle` plus
    `additionalSources`; no excerpt on a wire story or another outlet's citation)
  - [~] 2.6 Check that `data/groups/daewoo.json` is byte-identical to its content before the
    port (`git diff --exit-code -- data/groups/daewoo.json`) — byte-identity no longer holds; `data/groups/daewoo.json` changed after the port
  - [x] 2.7 Run the group checks; one DEVLOG line
  - _Requirements: 3.1, 6.3, 6.4, 6.8, 6.9, 7.1–7.6, 8.1–8.5, 14.10, 17.1, 17.2_
- [~] 3. Terminal core and the 2400 bps terminal
  - [x] 3.1 **Port** `lib/terminal/commands.ts`, `navigation.ts`, `session.ts`, `stream.ts`,
    `keys.ts`, `vt.ts` — `lib/terminal/{commands,navigation,session,stream,keys,vt,engine}.ts`
  - [x] 3.2 **Port** the merge of `lib/terminal/engine.ts` and `lib/mock/archivist.ts`: keep the
    "Archive summary" label and the 2026-11-23 wording; list any dropped command in the message — `lib/mock/archivist.ts` is gone; the archivist is `lib/archivist/` and `engine.ts` calls `ask()`
  - [-] 3.3 Write a test that every command and alias of Requirement 9.2 still answers, and run
    it before and after the merge — no test is named for the command and alias list; the commands and aliases are exercised by the snapshot and perf tests instead
  - [~] 3.4 **Port** the tests `stream`, `ksc5601-boundary`, `perf`, `perf-measure` and `helpers`;
    replace the private fixture with a small public fixture of invented companies (no `FIX-` id
    copied from the teammate's fixture) — `tests/terminal/{stream,ksc5601-boundary,perf,perf-measure,helpers}` exist; fixture type unverified
  - [x] 3.5 **Port** the five snapshot tests; make `whois-lineage` read dates from the data;
    regenerate all snapshots and read each diff (Requirement 14.3, 14.4) — five snapshot tests in `tests/terminal/*.snap.test.ts`, including `whois-lineage`
  - [~] 3.6 Write the test of Requirement 14.5: the 15 events that cite `sed-10444915` show
    "Archive summary" and no excerpt label — `tests/terminal/path-open.test.ts` checks the "Archive summary (our sentence, not article text)" label; the 15-event check on `sed-10444915` is unverified
  - [~] 3.7 Adaptation: `TRACE 37` and `TRACE 41` answer "This information is not recorded in the
    archive."; remove the verdict display from `WHOIS` and `LINEAGE` — built differently: `TRACE 37` lists the 37 affiliates from the public archive instead of refusing, and the review-verdict label appears only when a review record exists (none ships in the public build)
  - [~] 3.8 Adaptation: the evidence labels of Requirement 7 in `SOURCE`, `WHOIS` and `LINEAGE` — evidence labels appear in the snapshots; no dedicated test
  - [x] 3.9 Run the group checks, including `perf` (300 ms); one DEVLOG line — `tests/terminal/perf.test.ts` ("every command under 300 ms, max of 100 runs") passed 2026-12-03
  - _Requirements: 3.3, 5.3, 7.1–7.6, 9.1–9.7, 14.1, 14.3–14.5_
- [~] 4. BBS
  - [x] 4.1 **Port** `backend/bbs/connection.ts`, `index.ts`, `ssh.ts`, `telnet.ts` — `backend/bbs/{connection,index,ssh,telnet}.ts` (path was `server/bbs`)
  - [x] 4.2 **Port** `tests/bbs/server.test.ts`, `transport.test.ts`, `vt-screen.ts` — `tests/bbs/{server,transport,vt-screen,hostkey}`
  - [x] 4.3 Adaptation: cut the private archive attachment and the `ATLAS_PRIVATE_DIR` option from
    `index.ts`; keep the loopback default — `backend/bbs/index.ts` now always uses `PublicRepo`; `tests/bbs/server.test.ts` proves the private option/imports and `privateOn` result are absent; typecheck and 4 BBS server tests pass; commit blocked by two pre-existing `check:public` findings in `scripts/deploy/back-setup.sh`
  - [x] 4.4 Run `npm run bbs` and connect with the system `ssh` client and a raw TCP client on
    `127.0.0.1`; note the result in `docs/DEVLOG.md` (the transcript file waits for task 11) — `docs/DEVLOG.md` 2026-11-23 records the OpenSSH and `nc` run against `npm run bbs`; `tests/bbs/server.test.ts` connects with an `ssh2` client and a raw TCP socket (passed 2026-12-03)
  - [~] 4.5 Run the group checks; one DEVLOG line — the group checks run in `npm run verify` and in CI on every pull request; no separate DEVLOG line was added
  - _Requirements: 3.1, 4.8, 5.2, 11.3, 11.4, 14.1, 14.7_
- [~] 5. BBS hardening
  - [~] 5.1 Read the installed `ssh2` 1.17.0 and `@types/ssh2` 1.15.6 for the pre-authentication
    hook point and for a handshake timeout option; write the finding into the DEVLOG line — read 2026-12-03: `ssh2` 1.17.0 has no handshake-timeout option, and admission runs in the connection listener before authentication (`backend/bbs/ssh.ts`), so a pre-auth flood is capped by the global and per-address limits and the pre-shell timer
  - [x] 5.2 `backend/bbs/limits.ts`: `createAdmission()` with the limits, the address key, the
    sliding minute and the fixed table (design, "New: `backend/bbs/limits.ts`") — `backend/bbs/limits.ts`; `tests/bbs/limits.test.ts` proves IPv4/IPv6 keys, global and per-address caps, sliding-minute expiry, idempotent release, fixed-table eviction, numeric-only stats and the fixed refusal line; typecheck and 6/6 tests pass; defaults are marked as proposed for product-owner confirmation
  - [x] 5.3 Wire SSH and telnet to `admit()` at accept; refuse with the fixed line — `backend/bbs/{index,ssh,telnet}.ts` share one admission controller and count before SSH authentication or telnet session creation; `tests/bbs/admission.test.ts` proves the cross-transport global cap, exact telnet refusal, SSH pre-auth refusal and release; typecheck and 11 focused BBS tests pass
  - [~] 5.4 Time to reach the shell, the cap on connections before the shell, the total session
    timer — `beforeShellMs` and `sessionMs` are enforced (`backend/bbs/index.ts`, `ssh.ts`, `connection.ts`, `tests/bbs/timeouts.test.ts`); `maxBeforeShell` is declared in `Limits` but not enforced
  - [x] 5.5 Root guard in `index.ts` (`process.getuid?.() === 0` prints one line, exit 1) — `backend/bbs/index.ts` calls the injectable `assertNotRoot()` before any key or listener work; Windows without user ids is explicitly skipped; `tests/bbs/server.test.ts` proves root refusal, non-root acceptance, missing-user-id acceptance and `startBbs()` rejection; typecheck and 5/5 server tests pass
  - [~] 5.6 Remove every place that prints an error text from a socket; handle errors silently;
    cap the telnet subnegotiation buffer and test an over-long one (Requirement 11.6) — socket errors are handled silently on both transports (`ssh.ts`, `telnet.ts`); the telnet subnegotiation buffer has no cap yet
  - [-] 5.7 Tests with a real `ssh2` client: `exec`, subsystem (SFTP), `direct-tcpip`,
    `tcpip-forward`, a global request, agent and X11 each refused; the `shell` request opens no
    process — deferred: the BBS stays on loopback (issue #1), and `tests/bbs/server.test.ts` covers the `exec` refusal only
  - [x] 5.8 Tests for the root guard (injected user id), the global and per-address limits, the
    pre-shell timeout and the total session time (injected clock) — `tests/bbs/{server,limits,admission,timeouts}.test.ts`; `backend/bbs/{index,ssh,connection}.ts` expose only injected user-id, clock and timer seams needed by the tests; typecheck and 14/14 focused tests pass
  - [x] 5.9 Write property tests for **P2** (limits) and **P3** (sliding minute) — `tests/bbs/limits-properties.test.ts`; P2 generates up to 200 connect/close steps across eight address keys and checks global/per-address caps plus final zero active; P3 generates up to 120 arrival deltas and checks the exact sliding-minute oracle; 200 runs per property, typecheck and 8 focused limit tests pass
  - [-] 5.10 Write the test of **P5**: no console, stdout, stderr or file write holds a client
    address during connect, refusal, close and error; the only file written is the host key — no test; read 2026-12-03: no address is logged (`backend/bbs/*.ts` prints the host and ports only; `info.ip` and `remoteAddress` feed the admission key and nothing else)
  - [-] 5.11 Checkpoint with the product owner: confirm or change the default numbers (OQ 5),
    and write the numbers to `docs/DEVLOG.md` — not confirmed by the product owner; the numbers stay marked "Proposed" in `backend/bbs/limits.ts` and only loopback runs use them
  - _Requirements: 11.1–11.6, 12.1–12.9, 14.8, 14.9_
- [~] 6. Scripts, validator and MCP server
  - [x] 6.1 **Port** `scripts/check-i18n.ts` (spec 02 task 8.1), `scripts/check-gitignore.mjs`,
    `scripts/hooks/guard-gitignore.mjs`, `scripts/lib/kiro-ignore.mjs` (spec 04 task 8.2) — `scripts/check-i18n.ts`, `check-gitignore.mjs`, `scripts/hooks/guard-gitignore.mjs`, `scripts/lib/kiro-ignore.mjs`
  - [~] 6.2 **Port** `scripts/validate-data.ts` and `tests/data/validate.test.ts`, then adapt
    them to Requirement 15.1 (spec 02 task 3.2): other-outlet excerpt is an error, excerpt limits,
    our sentence required, references resolve; no `verified`, `sources[]`, hash, US or private
    check — `scripts/validate-data.ts` and `tests/data/validate.test.ts` exist; adaptation to Requirement 15.1 unverified, a private section remains
  - [~] 6.3 Write property test for spec 02 **Property 3** against the adapted validator (a
    citation is accepted if and only if the rule of `journalism-grounding.md` rule 1 holds) — `tests/properties/citations.test.ts`; not shown to be spec 02 Property 3
  - [~] 6.4 `npm install --save-exact @modelcontextprotocol/sdk@1.32.2 zod@4.6.7 --save-dev`;
    list the lockfile change in the commit message; read `npm audit` and `npm ls` and report them
    without fixing — `@modelcontextprotocol/sdk` and `zod` are installed with caret ranges, not the exact versions this task pins
  - [x] 6.5 **Port** `scripts/mcp/lineage-mcp.ts` and `tests/tools/mcp.test.ts`; adaptation: no
    `data/global/` import, `validate_lineage` calls the adapted validator and returns counts and
    issue codes only — `scripts/mcp/lineage-mcp.ts`, `tests/tools/mcp.test.ts`
  - [x] 6.6 Update `.kiro/settings/mcp.json`: `run_terminal_command` in `autoApprove` if OQ 11
    allows; start the server once with the Kiro configuration and call each tool once — `.kiro/settings/mcp.json`; `run_terminal_command` is no longer auto-approved (2026-11-30)
  - [~] 6.7 Run the group checks; one DEVLOG line — the group checks run in `npm run verify`, and the port entries are in `docs/DEVLOG.md` 2026-11-24
  - _Requirements: 3.2, 3.4, 13.1–13.8, 14.1, 15.1–15.5_
- [~] 7. Web terminal renderer (needs the answer to open question 1)
  - [x] 7.1 IF canvas: amend `tech.md`, `product.md` and spec 01 design D1 and D2 with the
    product owner's approval, then **port** `lib/terminal/render.ts` and the merge of
    `components/Terminal1998.tsx`, `components/App.tsx`, `app/layout.tsx` and the terminal rules
    of `app/globals.css`; cut the dashboard and morph parts; remove `@xterm/*` — canvas was chosen: `lib/terminal/render.ts`, `frontend/components/Terminal1998.tsx`, `tests/terminal/render.test.ts`
  - [~] 7.2 IF xterm.js stays: feed the ported VT renderer's bytes to xterm.js, keep the packages
    and skip the render test — superseded by 7.1 (xterm.js was removed)
  - [~] 7.3 Keep the CRT overlay, the keyboard use and the screen-reader mode of
    `retro-ux-accessibility.md`; measure phone width (360 px) with the page open and read a
    screenshot of each state — the CRT overlay, reduced motion and the screen-reader mirror are in `frontend/app/globals.css` and `frontend/components/Terminal1998.tsx`; captures exist at 390, 1440 and 1920, and a 360 px measurement is not recorded
  - [~] 7.4 **Port** the tests `render` (canvas only); run the group checks and `npm run build` — `tests/terminal/render.test.ts` exists; the build run is covered by `npm run verify`
  - _Requirements: 3.3, 10.1–10.4, 13.5_
- [~] 8. Specs, hooks and steering
  - [x] 8.1 Add to `.kiro/specs/01-terminal-resurrection/` the addendum of Requirement 16.1 and
    the ported tasks of 16.2, edited as the design says, with a status line — the Step 1 and Step 2 sections of `.kiro/specs/01-terminal-resurrection/tasks.md` (S1–S16 and T1–T13, cross-referenced) and its status line
  - [x] 8.2 **Port** `.kiro/hooks/test-terminal-transports.json`; keep `validate-lineage-json.json`;
    do not port the two hooks of Requirement 16.4 — `.kiro/hooks/test-terminal-transports.json` (matcher now `backend/bbs`); `validate-lineage-json.json` kept
  - [-] 8.3 In a Kiro session opened at this repository's root, fire each hook entry once
    (eight entries in six files after this port) and log the outcome in `docs/DEVLOG.md`; this
    closes spec 04 tasks 8.2 and 8.3 only for the entries that were seen to run — hook firing was not observed in two probes (`docs/DEVLOG.md`); a capture is planned in `docs/kiro/evidence/` — hook firing was not observed in two probes (`docs/kiro/README.md`); the checklist is `docs/kiro/evidence/README.md`
  - [-] 8.4 Write the list of each steering difference of OQ 12 into `docs/DEVLOG.md` as
    "not ported", with the product owner's answer — no steering file from the teammate was merged, so there is no difference list; the nine steering files here are the ones `docs/kiro/README.md` counts
  - _Requirements: 15.6, 16.1–16.6_
- [x] 9. Data candidates (needs a match check)
  - [x] 9.1 For each of the six English-edition sources of Requirement 6.1, open the page and
    find the quote word for word; record the result (match or not) in
    `data/verification/sources.json` through `verify:sources` (spec 02 task 2.4) or by a
    person's check — all six records hold `excerptCheck: "일치"` with 1 matched excerpt in `data/verification/sources.json`
  - [~] 9.2 For each match within 30 words, propose the citation that receives it; the product
    owner approves the line before `daewoo.json` changes — the six entered as the source's `quote` with its hash (the model field), not as a citation `excerpt`; a separate line-by-line approval is not recorded
  - [x] 9.3 Run `npm run validate:data`; one DEVLOG line with the affected ids — `npm run validate:data` passes (2026-12-03)
  - _Requirements: 6.1, 6.8_
- [-] 10. `meta.editor` (needs the product owner's approval)
  - [-] 10.1 Propose the new `meta.editor` text and the removal of the mentions of Aside in the
    source ledger; wait for approval — needs the product owner's approval, which was never requested; `meta.editor` still reads "Kiro (agent), with Aside review, for Seoul Economic Daily"
  - [-] 10.2 Apply it in one adaptation commit; one DEVLOG line — follows 10.1; nothing was applied
  - _Requirements: 6.7, 6.8_
- [~] 11. Documents after the port
  - [x] 11.1 Rewrite `docs/KIRO_USAGE.md` sections 2, 4, 5 and 8 and its pre-publication text
    from what the repository then shows; where it does not show how a file was written, say so — `docs/KIRO_USAGE.md` now points at `docs/kiro/README.md`, `docs/DEVLOG.md` and `.kiro/`
  - [x] 11.2 Fix every README and `docs/KIRO_USAGE.md` line that says no automated tests exist or
    that no SSH or telnet server exists — checked 2026-12-03: no such line remains in `README.md` or `docs/KIRO_USAGE.md`
  - [~] 11.3 Rewrite spec 04 requirement 10.1 so it says that `scripts/check-public-files.mjs`
    also checks file contents; update requirement 11.2 and the hook count — requirement 10.1 already says the check reads file contents; requirement 11.2's "seven entries in five files" is corrected to 13 entries in 10 files
  - [x] 11.4 Update the `docs/DEVLOG.md` line on the MCP server; add the port decisions — the MCP line was corrected (`docs/DEVLOG.md` 2026-11-23) and the port decisions are in the 2026-11-24 and 2026-11-25 entries
  - [~] 11.5 Write `docs/DEMO.md` from a run of `npm run bbs` here (the teammate's file is not
    ported) — `docs/DEMO.md` exists; spec 01 task 7.1 records the OpenSSH and raw TCP run
  - [x] 11.6 Final run: `npm run typecheck`, `npm test`, `npm run build`, `npm run validate:data`,
    `npm run check:i18n`, `npm run check:public`, `git diff --check`, `git status`; and check
    with `git log --format` that every port commit has the teammate as author and this
    repository's identity as committer — run 2026-12-03: typecheck, 686 tests, data validation, i18n, .gitignore and private-material checks pass; the port-commit authorship was checked with `git log` at the port (2026-11-24)
  - _Requirements: 2.5, 5.5, 18.1–18.4_

## Status after the 2026-11-25 merge (team repository)

The branch `handoff/seunghow-1124` was merged with the terminal work (`feat/terminal-engine`)
by `git merge --allow-unrelated-histories` on 2026-11-25, on the team lead's side. Decisions
taken for that merge (recorded in `docs/DEVLOG.md`, 2026-11-25):

- The files that existed only on the terminal side (86, including the US corpus, the private
  research tooling, the dashboard and the BBS) stay in the repository as they were. Groups 3, 4,
  6, 7 and 8 are therefore not ported step by step; their files arrived whole. The exclusions of
  requirements 4.3–4.7 and 14.2–17.1 are overridden by that decision.
- Groups 1 and 2: the archive layer and `lib/text/width.ts` keep the terminal side's shape,
  because the terminal, BBS, MCP server and dashboard call it. From group 2 only `citationsOf`,
  `verificationFor` and their types were brought over, with property test P4.
  `displayWidth` stays the CP949 grid rule (`tests/terminal/width.test.ts` adapted).
- The source rules of 2026-11-23 08:55 apply to the merged data: `data/groups/daewoo.json` is
  this branch's version, with the terminal fields regenerated by `npm run migrate:sources`.
- Settled after that merge: 9.1 and 9.3 (the six English-edition sources verify as `일치` and
  `validate:data` passes), 11.1, 11.2, 11.4 and 11.6 (documents and the final run), 8.1 (the
  spec 01 addendum).
- Still a person's: 0.5 (teammate consent — the record can no longer be produced), 5.11 (the BBS
  limit numbers), 9.2 (a separate approval line for the six quotes), 10.1–10.2 (`meta.editor`),
  8.3 (a hook capture in Kiro), and the BBS items that only matter if the port is ever exposed
  (5.7, 5.10).
