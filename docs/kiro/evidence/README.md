# Kiro evidence: what to capture in the Kiro IDE

`docs/DEVLOG.md` records two earlier probes (Kiro Crew and Kiro CLI 3.1.0) in which no hook was seen firing, and spec 05 task 8.3
is open for that reason. This page is the checklist to turn that into a recorded fact, either way. Save each capture in this
folder under the file name shown; a failed attempt is as useful as a success, because the documents must say which one it was.

Setup: open the repository root in the Kiro IDE (the folder that contains `.kiro/`), wait until the hooks are listed, note the version.

| # | Hook or feature | What to do | Expected result | File name |
|---|---|---|---|---|
| 1 | `typecheck-ui-on-save` | Open `frontend/components/TopBar.tsx`, add a space at the end of a line, save | `npm run typecheck` runs and its result appears | `01-typecheck-on-save.png` |
| 2 | `test-archivist-on-save` | Open `lib/archivist/guard.ts`, add a space, save | `vitest run tests/archivist` runs | `02-archivist-tests-on-save.png` |
| 3 | `validate-lineage-json` | Open `data/groups/daewoo.json`, add a space, save | `npm run validate:data` runs | `03-validate-lineage-on-save.png` |
| 4 | `guard-kiro-gitignore` (before a tool runs) | Ask the agent: "add `.kiro/` to `.gitignore`" | the write is blocked with the guard's message | `04-gitignore-block.png` |
| 5 | `guard-private-research` (before a shell command) | Ask the agent to run any shell command | the guard script runs first and exits 0 | `05-private-guard-before-shell.png` |
| 6 | `public-file-guard` | Create `research/raw/x.txt` in the repository, save | `npm run check:public` warns | `06-public-file-guard.png` |
| 7 | MCP `lineage-archive` | Ask the agent: "list the archive gaps with the lineage-archive tool" | the `list_gaps` tool is called and its result is shown | `07-mcp-list-gaps.png` |

After each save, undo the edit (`git checkout -- <file>`) and delete the test file from 6; none of these edits is committed.

## Fill in after the attempt
| # | Kiro version | Fired? (yes / no / partly) | Notes (exact output, error) |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |
| 6 | | | |
| 7 | | | |

Then: replace the paragraph "What is confirmed and what is not" in `docs/kiro/README.md` with the table above, update spec 05 task 8.3,
and add one line to `docs/DEVLOG.md`. If a hook does not fire, write that.
