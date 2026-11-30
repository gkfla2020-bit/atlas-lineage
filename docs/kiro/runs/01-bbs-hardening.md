# Kiro run 01: BBS admission limits and root guard (spec 05, tasks 4.3, 5.2, 5.3, 5.5, 5.8, 5.9)

Purpose: execute a real spec task list in Kiro and keep the trace. The spec is
`.kiro/specs/05-teammate-port/` (requirements 11 and 12, design "New: `backend/bbs/limits.ts`").
The run is deliberately limited to six tasks so that it fits in one sitting: **4.3** (remove the private archive option from the BBS), **5.2** (`limits.ts`), **5.3** (wire SSH and telnet to `admit()` at accept), **5.5** (root guard), **5.8** (tests for the root guard and the global and per-address limits, with an injected clock) and **5.9** (property tests P2 and P3).
Not in this run: 5.1, 5.4 (pre-shell and total-session timers), 5.6, 5.7, 5.10 and 5.11 (a decision of the product owner); they stay open on the board. The pre-shell timeout and total-session cases of 5.8 belong to 5.4 and are left out.

Status: **prepared, not yet run.** Fill the record at the end after the run.

## Before the run (2 minutes)
1. `git switch -c kiro/bbs-hardening origin/main` at the repository root; `npm ci`.
2. Open the repository root in the Kiro IDE (or Kiro Crew). Check that the spec appears and that the steering files load.
3. Note the Kiro surface and version (for example "Kiro IDE x.y", "Kiro CLI 3.1.0", "Kiro Crew").

## Prompt to give the Kiro agent
> Work from the spec in `.kiro/specs/05-teammate-port/`. Execute exactly these tasks, in this order, one at a time: 4.3, 5.2, 5.3, 5.5, 5.8, 5.9. After each task: run the tests it names, tick the box in `tasks.md` and add the file and test names that prove it on that line. Follow requirements 11 and 12 (items 12.1, 12.2, 12.3, 12.6, 12.7, 12.8, 12.9) and the design section "New: `backend/bbs/limits.ts`" exactly; the default numbers are a proposal for the product owner and must be marked as such in a code comment. Rules: edit only the files listed below; never print or store a visitor's address; do not add dependencies; do not touch `data/`, `frontend/`, `backend/api/` or `private/`. When a task is finished, show the diff summary and wait for my "continue". Stop after 5.9.

## Files the agent may touch
`backend/bbs/{index,ssh,telnet,connection}.ts`, new `backend/bbs/limits.ts`, `tests/bbs/*`, `.kiro/specs/05-teammate-port/tasks.md`, `docs/DEVLOG.md` (one line per group).

## Acceptance (I check these after the run)
- `npx vitest run tests/bbs` and then `npm run verify` pass; `tests/bbs/` gains tests for `limits.ts` (injected clock) and the root guard.
- `rg "console\.|process\.std(out|err)" backend/bbs` shows no line that can hold a client address.
- `npm run bbs`, then `ssh -p 1998 guest@127.0.0.1` still reaches the menu; connections beyond the per-address limit are refused with the fixed line "Too many sessions. Try again later." (12.9).
- Each ticked task names its file and test.

## Record of the run (fill in after)
| Item | Value |
|---|---|
| Date and time | |
| Kiro surface and version | |
| Branch and first/last commit | |
| Tasks completed by the agent | |
| Tasks the agent stopped on or got wrong | |
| Hooks seen firing during the run (name, output) | |
| Capture (screenshot or exported session) | `docs/kiro/evidence/` file names |
| Review notes after the diff check | |
