# Kiro run 01: BBS hardening (spec 05, group 5 and task 4.3)

Purpose: execute a real spec task list in Kiro and keep the trace. The spec is
`.kiro/specs/05-teammate-port/` (requirements 11 and 12, design "New: `backend/bbs/limits.ts`", tasks 4.3 and 5.1 to 5.10).
Task 5.11 is a decision of the product owner and is not part of the run.

Status: **prepared, not yet run.** Fill the record at the end after the run.

## Before the run (2 minutes)
1. `git switch -c kiro/bbs-hardening origin/main` at the repository root; `npm ci`.
2. Open the repository root in the Kiro IDE (or Kiro Crew). Check that the spec appears and that the steering files load.
3. Note the Kiro surface and version (for example "Kiro IDE x.y", "Kiro CLI 3.1.0", "Kiro Crew").

## Prompt to give the Kiro agent
> Work from the spec in `.kiro/specs/05-teammate-port/`. Execute task 4.3 and the whole of group 5 (tasks 5.1 to 5.10) in order, one task at a time. After each task: run the tests it names, tick the box in `tasks.md` and add the file and test names that prove it on that line. Follow requirements 11 and 12 and the design section "New: `backend/bbs/limits.ts`" exactly; the default numbers are a proposal for the product owner and must be marked as such in code comments. Rules: edit only the files listed below; never print or store a visitor's address; do not add dependencies; do not touch `data/`, `frontend/`, `backend/api/` or `private/`. When a task is finished, show the diff summary and wait for my "continue". Stop after 5.10 and do not do 5.11.

## Files the agent may touch
`backend/bbs/{index,ssh,telnet,connection}.ts`, new `backend/bbs/limits.ts`, `tests/bbs/*`, `.kiro/specs/05-teammate-port/tasks.md`, `docs/DEVLOG.md` (one line per group).

## Acceptance (I check these after the run)
- `npx vitest run tests/bbs` and then `npm run verify` pass.
- `rg "console\.|process\.std(out|err)" backend/bbs` shows no line that can hold a client address.
- `npm run bbs`, then `ssh -p 1998 guest@127.0.0.1` still reaches the menu; a second and third quick connection from one address is refused with the fixed line.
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
