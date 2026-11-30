# How Kiro shaped ATLAS Lineage

This page maps each Kiro feature used in this repository to the file that proves it and the
problem it caught. Every claim points to a committed file or a log entry in
[`docs/DEVLOG.md`](../DEVLOG.md). Nothing here is a claim without a file behind it.

## At a glance

| Kiro feature | In this repository | Count |
|---|---|---|
| Specs (requirements, design, tasks) | `.kiro/specs/01-terminal-resurrection`, `02-lineage-graph-engine`, `03-grounded-ai-archivist`, `04-terminal-to-dashboard-continuity` | 4 specs |
| Steering | `.kiro/steering/*.md` (4 always-on, 4 file-matched) | 8 files |
| Agent hooks | `.kiro/hooks/*.json` (5 on file save, 2 before a tool runs) | 7 hooks |
| MCP | `.kiro/settings/mcp.json` → `scripts/mcp/lineage-mcp.ts` | 1 server, 6 tools |
| Property-based testing | `fast-check` in `tests/terminal/cp949.test.ts`, `tests/terminal/parser.test.ts`, `tests/bbs/transport.test.ts` | 3 files |

## Specs: requirements first, then code

Each spec has `requirements.md`, `design.md` and `tasks.md`.

- **01 Terminal Resurrection.** One command engine serves the browser, SSH and telnet.
- **02 Lineage Graph Engine.** One JSON file per business group becomes a time-aware succession
  graph; the graph view, the terminal tree and the archivist read the same engine output.
- **03 Grounded AI Archivist.** Answers only from the verified archive; an optional LLM answer
  must pass a citation guard first.
- **04 Terminal to Dashboard Continuity.** Carries the company a visitor looked up in the terminal
  into the 2026 explorer. The spec compared three state-transfer designs, kept resolution in the
  isomorphic terminal engine, and added a pure graph-focus mapper. Eight focused tests and the
  full 251-test verification passed; desktop, U.S., no-context and narrow-screen paths were run
  against the real app. See `docs/worklog/2026-11/2026-11-30-terminal-dashboard-continuity.md`.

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

| Hook | Trigger | Why it exists |
|---|---|---|
| Typecheck UI and engine code on save | After saving `components`, `app` or `lib` TypeScript | Reports a broken prop or data field when the file is saved, not at the next CI run |
| Validate lineage JSON on save | After saving `data/groups/*.json` | Schema plus semantic checks: time order, succession cycles, mandatory Seoul Economic Daily sources, gaps |
| Validate US corpus on save | After saving `data/global/*.json` | FY1998 baseline per company, quote length and hashes, owner-change counts |
| Check i18n parity on save | After saving message catalogues or group files | Lists every key missing in an enabled locale |
| Terminal and BBS tests on save | After saving `lib/terminal` or `server/bbs` code | Keeps the web, SSH and telnet screens identical |
| Block `.gitignore` edits that hide `.kiro` | Before a write tool runs | The competition requires `/.kiro` to stay committed |
| Block private research from entering the repo | Before a shell command runs | Scans tracked, staged and new files for research IDs, private folder names and `.docx` files |

## MCP: the archive as a tool for the agent

`lineage-archive` exposes six tools: `validate_lineage`, `search_archive`, `trace_affiliate`,
`list_gaps`, `check_i18n` and `run_terminal_command`. It serves public data only, because MCP
output enters the agent's context and the private research notes must not leave their folder.
The same terminal command engine answers through MCP, the browser, SSH and telnet.

## Property-based testing

`fast-check` properties cover the parts where typed or wide-character input could break the screen:

| Property | File |
|---|---|
| `parse` and `runCommand` never throw on any input | `tests/terminal/parser.test.ts` |
| Every wrapped line fits the requested width (CP949 two-cell Hangul) | `tests/terminal/cp949.test.ts` |
| Any typed text followed by Enter gives the same screen over the transports | `tests/bbs/transport.test.ts` |

## Bugs found by tests

- The Blockbuster and Kodak Chapter 11 quotes first stopped before the words "voluntary
  petitions", so they did not prove the filing. A test caught it (DEVLOG, 2026-11-23); the quotes
  were lengthened (still at most 200 characters).
- Over SSH and telnet, a command that arrived in one packet while a page was open lost every
  letter but the first (`BYE` became `B`). The longer WHOIS output made a live BBS test hit it. The
  fix is in `server/bbs/connection.ts` and a regression test fails without it.

## Where Claude Code was used instead of Kiro
Recorded so the write-up does not credit Kiro for work it did not do. The person who made the changes below used Claude Code in a local session:
- Design iterations and implementation of the question card, the `STORY` and signal screens, the prologue, the 2026 arrival (correction-style chart with fan, lifespan bars and playback) and the explorer layer, the terminal menu, the 1998-to-2026 bridge (tab names, link to the terminal, transition), the narrative bible and glossary, and the demo-video pipeline (`tools/video`); see `docs/design/*/` and `docs/worklog/`.
- "Ask the archive" P1 (`lib/archivist/compose.ts`, `tests/archivist/eval.test.ts`). The Kiro spec for the archivist (`.kiro/specs/03-grounded-ai-archivist`) was **not** used to build it.
- CI speed-up, branching rules, PR template and worklog setup.
Spec 04 (terminal to dashboard continuity) is reserved for a Kiro experiment; no result exists yet. Counts of Kiro specs, hooks and steering above come from the files in `.kiro/`.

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
