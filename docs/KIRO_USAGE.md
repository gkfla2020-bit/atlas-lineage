# How Kiro was used in this repository

This page describes only what the repository holds: `.kiro/specs`, `.kiro/steering`,
`docs/DEVLOG.md`, the git history and the code. Each statement names its file or commit.
Where the repository does not settle a point, the page says "not recorded".

Commit hashes are the ones in the repository today. The pre-publication history rewrite
recorded in `docs/DEVLOG.md` changed every hash, so older notes may cite hashes that no
longer exist. Commit times are the commit timestamps, not the time the work was done.

## 1. What was used

| Kiro feature | In this repository |
|---|---|
| Specs | Four specs in `.kiro/specs/`, each with `requirements.md`, `design.md` and `tasks.md`. |
| Steering | Seven files in `.kiro/steering/`. Four are always included, three are included by file match (front matter `inclusion`). |
| Hooks | Not described. See section 4. |
| Kiro Crew | One trace in the repository. See section 6. |

## 2. Specs

All four specs were written before the code that touches them: specs 01 to 03 in
`e7b52cc` (2026-11-20 09:03), spec 04 between `23637b5` and `0e05547` (2026-11-22 to
2026-11-23). None of the 110 task checkboxes in the four `tasks.md` files is ticked.

| Spec | Purpose | Status in the files | What came out of it |
|---|---|---|---|
| 01 Terminal resurrection | One command engine for a web, SSH and telnet 1998 terminal (8 requirements, 24 tasks) | No status line, no approval recorded | `lib/text/width.ts` (task 1.1, in `ecc41d6`). The terminal in the mockup was built outside the task list under other file names (section 7). No SSH or telnet server exists. |
| 02 Lineage graph engine | One JSON file per business group, validator, graph, year snapshots, viewer (9 requirements, 29 tasks) | No status line, no approval recorded | `lib/types.ts`, `lib/lineage/dates.ts`, `data/groups/daewoo.json`, `data/verification/atlas-groups.json` (tasks 1.1, 1.2, 2.2, 2.3, in `ecc41d6`). Not written: the JSON Schema, the validator, `graph.ts`, `snapshot.ts`, `scripts/verify-sources.ts`, `scripts/check-i18n.ts`. |
| 03 Grounded AI archivist | Answers only from archive records, each sentence cited, optional LLM behind a citation guard (6 requirements, 21 tasks) | No status line, no approval recorded | Nothing from its tasks. The mockup has five prepared answers in `lib/mock/archivist.ts`, with no LLM. |
| 04 Research ingest | Rules and gates for loading outside research files into `data/` (12 requirements, 36 tasks) | Requirements, design and tasks each carry a status line: approved by the product owner on 2026-11-23. Requirements and design were re-approved after the 08:55 amendment; the tasks file records its first approval. | The three spec files, `.kiro/steering/research-data.md` (`f1d7814`) and the approval commits. No task is implemented: `lib/ingest/` and `scripts/research/ingest.ts` do not exist, so nothing is loaded into `data/` through the ingest. |

Spec 04 shows the full loop in git order: requirements draft `23637b5`, revised and
approved `98bfdeb`, design draft `c06be81`, design approved `1bc8737`, tasks draft
`59c2b97`, re-approval after the amendment recorded in `0e05547`.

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

No hook is described here. The hook files in `.kiro/hooks/` call scripts that are not in
the repository yet, and the repository records no hook run. The source ledger
(`data/notes/daewoo-source-ledger.md`, "Open items") says hooks were not seen to run, and
requirement 11.2 of spec 04 says no hook is named in the submission text until it has been
seen firing and the result is logged in `docs/DEVLOG.md`. No such log line exists.

## 5. Spec-driven development and conversational building

The repository does not hold the prompts, so "conversational" below means: built without a
task from a `tasks.md` file. How each part was prompted is not recorded. No part was built
twice with both approaches, so the table compares different areas, not a controlled test.

| Area | Approach | Evidence | Outcome |
|---|---|---|---|
| Source and grounding rules | Spec and steering first | `e7b52cc` (steering) precedes `ecc41d6` (data); DEVLOG entries 1 to 7 | DEVLOG records seven items the rules caught or settled. Entry 1 states what would have shipped without the rule; that is the log's own statement. |
| Daewoo data file | Spec 02 data tasks plus steering | `ecc41d6` creates `daewoo.json` and the ledger; spec 02 design corrected in the same commit | File exists (counts in `README.md`). Task boxes were not ticked. `scripts/verify-sources.ts` is not written, so no mechanical source check ran. |
| Clickable mockup: terminal, graph, microfilm viewer, demo archivist | Conversational, outside the task list | `55b3613` and `702f80f` (2026-11-20 10:35 and 10:55); file names differ from the specs (`lib/terminal/engine.ts`, not `parser.ts` and `commands.ts`; `components/Terminal1998.tsx`, not `WebTerminal.tsx`; `lib/mock/`, not `lib/archivist/`); `docs/mockup/README.md` calls it "Not the full build" | Per `README.md` and `docs/mockup/README.md`: terminal commands, graph with year slider, viewer and demo archivist. SSH, telnet, live AI and tests are absent. |
| Source-rule change of 2026-11-23 | Steering and specs first, then data and screens | Section 3, five commits | One rule change reached rules, specs, data, screens and the log in a fixed order. |
| Research ingest | Spec only, through approval | `23637b5` to `0e05547` | Approved requirements, design and tasks. No code yet. |
| Tests | Specified; the public-file guard's are written | Designs of specs 01 to 04 list correctness properties; `tests/` holds 32 tests of the public-file guard (run 2026-11-24, all passed); the terminal and BBS tests come with the spec 05 port | Exist for the guard only. |

What the table supports: the rules and the data followed specs and steering, and the
mockup did not follow the task lists. It does not show which approach produced fewer
errors in code, because the code has no tests and no error log of its own.

## 6. Kiro Crew

The repository has one trace. The ledger's open items say the hooks and steering were not
seen to run in the Kiro Crew session in which that note was written, and that they should be
checked in a Kiro session opened at the repository root.

The product owner states that the commits in this repository were made in Kiro Crew work
windows (`docs/DEVLOG.md`, 2026-11-24). That is the product owner's statement; the repository
does not show how any file was written. No commit message mentions Kiro Crew, so this page
says no more.

## 7. How decisions are logged

`docs/DEVLOG.md` is the decision log. Each 2026-11-20 entry names what happened, the rule
or decision involved and the result. The 2026-11-23 section
lists the product owner's decisions with the files they changed and the affected IDs, and
marks earlier decisions as superseded in place (for example the excerpt rule). `research-data.md`
requires one DEVLOG line for every load decision and every change to the first-load gate.

## 8. Not done yet

- All 110 spec tasks are unticked. Files that exist for spec 01 and 02 are listed in
  section 2. Spec 03 has none.
- `tests/` holds 32 tests of the public-file guard; `npm test` and `npm run typecheck` passed
  on 2026-11-24 (`docs/DEVLOG.md`). The terminal and BBS tests come with the spec 05 port.
- No hook has been seen to run, and the scripts they call are not written.
- No SSH or telnet server and no live AI archivist (`README.md`, "Not included yet").
- `scripts/verify-sources.ts` and `scripts/validate-data.ts` are not written, so no
  script checks the data against the rules. Source checks so far used
  `scripts/research/fetch-articles.ts` and a person reading the articles
  (`data/notes/daewoo-source-ledger.md`).
- Specs 01 to 03 carry no approval line.
