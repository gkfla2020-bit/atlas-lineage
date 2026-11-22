# Requirements: 04 Research Ingest

## Introduction
On 2026-11-22 a deep-research run delivered Daewoo lineage findings as JSON Lines in an
exchange format (sources, entities, events, relations, conflicts, open items, UI conventions).
The ingest validates those rows, applies a first-load gate and maps what survives into the
existing data model (`lib/types.ts`), so `data/groups/daewoo.json` and
`data/notes/daewoo-source-ledger.md` gain only what the archive's rules allow. The research
folder itself stays outside the repository.

Rules in force: `.kiro/steering/research-data.md` for the exchange rows;
`journalism-grounding.md`, `product.md`, spec 02's validator and the source ledger for
anything written to the repository. Where they disagree, the repository rules win.

### Scope of version 1
- Inputs: `<research dir>/jsonl/<module>/<type>.jsonl` for modules A1, A2a, A2b, A3, A4 and
  the reinforcement folders A3R (A3 + A3R rows) and A2R (A2a + A2b + A2R rows); the opening
  checks in `<research dir>/verify/<module>/열람확인.jsonl`; cross-review verdicts once they
  exist.
- Excluded: module A5 (SK hynix). It ran before the team decision due on 2026-11-24, and the
  product scope is Daewoo only.
- Not in scope: fetching or verifying articles (spec 02, `verify:sources`), UI changes (specs
  01 and 02), translating excerpts or titles.

### Measured input (2026-11-22, in-scope modules only)
| Item | Count |
|---|---|
| Unique rows | 800 (317 sources, 96 entities, 189 events, 34 relations, 43 conflicts, 75 open items, 46 UI conventions) |
| Rows repeated across folders | 408 identical, 0 with different content |
| References that do not resolve | 1 (`A1-CON-0010` → `A1-SRC-0031`) |
| URLs with look-alike characters / without a URL | 33 / 8 |
| Excerpts over 200 (news) or 300 (official) characters | 0 |
| Seoul Economic Daily sources | 10 of 317 |
| Events meeting gate conditions (a) and (b) | 68 of 189 |
| ... of which cite a verified Seoul Economic Daily source | 3 rows, 2 distinct facts |
| Relations meeting condition (a) | 13 of 34, none with a Seoul Economic Daily source |
| Cross-review verdicts | none yet (expected 2026-11-23 to 11-24) |

### Glossary
- **Exchange row**: one JSON object in a research `.jsonl` file.
- **Research dir**: the research folder outside the repository, given by configuration.
- **Gate**: the first-load conditions (a), (b), (c) in Requirement 4.
- **Fact**: a record shown as true in the archive: affiliate, transition, successor or
  timeline event.
- **Mapping table**: a committed file that links exchange IDs to archive IDs, written or
  confirmed by a person.
- **Load report**: the ingest's account of what was read, rejected, loaded and why.

## Requirement 1: Research input stays outside the repository
**User story:** As the archive editor, I want the ingest to read the research where it lives,
so that long excerpts and team members' names never enter the public repository.

1.1 THE SYSTEM SHALL read research input from the directory named by `ATLAS_RESEARCH_DIR` or
`--research-dir`, and SHALL refuse a directory inside the repository.
1.2 THE SYSTEM SHALL read only the configured modules and the file names listed in the scope,
and SHALL never write to the research directory.
1.3 WHILE the product scope is Daewoo only THE SYSTEM SHALL exclude module A5 and every row
whose ID starts with `A5-`.
1.4 IF the research directory is not configured or does not exist THEN check mode SHALL exit 0
with a "skipped" message, and write mode SHALL exit 1.
1.5 WHEN the same ID appears in several module folders THE SYSTEM SHALL keep one row if every
copy has the same content, and SHALL reject all copies with `DUPLICATE_CONFLICT` otherwise.

## Requirement 2: Every row is validated before anything else
**User story:** As the archive editor, I want bad rows rejected with a reason, so that I can
fix the research instead of the code.

2.1 THE SYSTEM SHALL check each row for the required fields of its type, an ID of the form
`<module>-<TYPE>-<four digits>` whose TYPE matches `type`, and allowed enumeration values.
2.2 THE SYSTEM SHALL reject a row with a reference that does not resolve within the input
(`UNRESOLVED_REFERENCE`).
2.3 THE SYSTEM SHALL accept only dates written `YYYY-MM-DD`, `YYYY-MM`, `YYYY` or `unknown`
that are real calendar dates, agree with `date_precision` and are not later than the research
cutoff (2026-11-21).
2.4 THE SYSTEM SHALL accept an event `date_kind` only from: announced, contract, approval,
closing, passed, promulgated, effective, applied, repealed, registered, postponed, unknown.
2.5 THE SYSTEM SHALL reject an `excerpt_original` longer than 200 Unicode code points for
news and other kinds, or 300 for `official_*` and `court` sources.
2.6 THE SYSTEM SHALL reject a source URL that, after normalization, is not an absolute http or
https URL.
2.7 THE SYSTEM SHALL report each rejected row with its ID, file, line and reason code, and
SHALL never modify a row while validating it.

## Requirement 3: URL look-alike characters are normalized and logged
3.1 THE SYSTEM SHALL replace U+2236 with `:` and U+00B7 with `.` in source URL fields only.
3.2 THE SYSTEM SHALL log every replacement (row ID, before, after) in the load report.
3.3 THE SYSTEM SHALL treat `null`, `""` and `"unknown"` URLs as missing (`URL_MISSING`). A
source without a URL SHALL NOT satisfy gate condition (a) and SHALL NOT be cited.
3.4 Normalization SHALL be idempotent and SHALL leave every non-URL field unchanged.

## Requirement 4: First-load gate
**User story:** As the product owner, I want only reviewed rows backed by opened sources to
load, so that the archive never shows an unverified claim.

4.1 THE SYSTEM SHALL pass a row only when (a) at least one source it cites has
`verified_opened: true` in its exchange row, (b) for events, `confidence` is `high` or
`medium`, and (c) the cross-review classified the row "load as is".
4.2 WHEN a row passes THE SYSTEM SHALL carry only its cited sources with
`verified_opened: true`.
4.3 THE SYSTEM SHALL NOT count an "열림" result in `research/verify` as `verified_opened`
unless a configuration flag, off by default, is switched on after the team records that
decision in `docs/DEVLOG.md`.
4.4 For relations, which carry no confidence, THE SYSTEM SHALL apply conditions (a) and (c).
4.5 THE SYSTEM SHALL read condition (c) from per-row verdict records (`load_as_is`,
`load_after_fix`, `re_research`). The verdict file format is proposed in the design and must
be agreed with the reviewers; until verdicts exist, (c) is unmet for every row.
4.6 Pending decision D1 (below) settles how rows without a verdict are handled.
4.7 THE SYSTEM SHALL list every excluded row in the load report with every condition it fails.
4.8 Every change to the gate SHALL be recorded as one line in `docs/DEVLOG.md` (date, change,
reason, affected IDs).

## Requirement 5: Repository rules decide what becomes a fact
**User story:** As a reader, I want every fact to link to a Seoul Economic Daily article, as
the product promises, even when the research used other sources.

5.1 THE SYSTEM SHALL write a gated row as a fact only when its supporting citation is a Seoul
Economic Daily article (`sedaily.com` or a subdomain, or the Naver News copy of a Seoul
Economic Daily story, press code 011, as the ledger allows) with a passing record in
`data/verification/sources.json`.
5.2 IF a gated row's supporting sources are not Seoul Economic Daily articles THEN THE SYSTEM
SHALL NOT write it as a fact.
5.3 WHERE the mapping table links such a row to an existing event THE SYSTEM SHALL add its
opened sources to that event's `crossChecks` (publisher, title, date, URL, note, checked at).
5.4 WHERE the mapping table links a row to an existing gap THE SYSTEM SHALL add only the search
terms written in the mapping table to that gap, never claim text.
5.5 THE SYSTEM SHALL keep citation excerpts written to `data/groups/` within the existing limit
(spec 02, `EXCERPT_LENGTH`) and verbatim; the 200/300 research limit never loosens it.
5.6 THE SYSTEM SHALL NOT write a fact dated after the publication date of its own source
(spec 02, `EVENT_AFTER_SOURCE`).

## Requirement 6: One mapping module into `lib/types.ts`
6.1 THE SYSTEM SHALL implement all mapping in one TypeScript module with no DOM or Node
imports, used by the scripts, the tests and the app alike.
6.2 THE SYSTEM SHALL match exchange entities to affiliates and owners only through the mapping
table. It SHALL list likely matches (same normalized name) in the load report for a person to
confirm, and SHALL NOT create an affiliate on its own.
6.3 THE SYSTEM SHALL map each exchange event to its own record, keep `date`, `date_precision`
and `date_kind`, and SHALL NOT merge two events of different date kinds into one date.
6.4 THE SYSTEM SHALL turn only relations with `status: "confirmed"` into transitions or
successors, and SHALL keep their `continuity`.
6.5 THE SYSTEM SHALL keep conflict rows with every claim and source, and SHALL NOT pick a value.
6.6 WHEN a gated row disagrees with an existing archive record THE SYSTEM SHALL leave the
record unchanged and report the disagreement as a conflict in the load report and in the
ledger's open items.
6.7 THE SYSTEM SHALL mark every record it writes with the exchange IDs it came from, so the
record can be traced, re-checked and removed.
6.8 IF a record needs an English or Korean text that the row does not provide THEN THE SYSTEM
SHALL NOT invent or machine-translate it; the record waits for an editor (`TEXT_MISSING`).
6.9 THE SYSTEM SHALL validate and report `ui_convention` rows (A4) but SHALL NOT write them to
`data/groups/`; they belong to the terminal spec after review.

## Requirement 7: Writing changes is explicit, additive and reversible
7.1 THE SYSTEM SHALL run in check mode by default and write files only with `--write`.
7.2 In write mode THE SYSTEM SHALL only add records, citations, cross-checks and gap hints. It
SHALL NOT delete or rewrite a record that does not carry research provenance.
7.3 THE SYSTEM SHALL refuse to write when `daewoo.json` fails the existing validator before the
run, and SHALL save nothing when the result fails it.
7.4 THE SYSTEM SHALL write new Seoul Economic Daily sources to a generated section of the
ledger, in the ledger's table format, and SHALL never change the hand-written sections.
7.5 IF the generated ledger section was edited by hand since the last write THEN THE SYSTEM
SHALL stop and report it.
7.6 WHEN a write run completes THE SYSTEM SHALL append one line to `docs/DEVLOG.md`: date,
counts loaded and excluded, affected IDs, report path.

## Requirement 8: Load report
8.1 THE SYSTEM SHALL print a summary in check mode and, in write mode, save the report to
`data/verification/research-load-report.json`.
8.2 THE SYSTEM SHALL count, per module and type: rows read, duplicates, valid, rejected by
reason, URL normalizations, gate results per condition, facts, cross-checks, gap hints,
unmatched entities and conflicts.
8.3 THE SYSTEM SHALL put only IDs, reason codes, counts, URLs and dates in the report, never
excerpts, titles or other text from the research.
8.4 THE SYSTEM SHALL produce a byte-identical report for the same input.

## Requirement 9: Nothing is made up
9.1 THE SYSTEM SHALL leave missing values missing and SHALL NOT fill them from defaults, other
rows or general knowledge.
9.2 THE SYSTEM SHALL use the existing wording for anything not loaded or not verified:
"확인 중" / "Being verified", and "마지막 확인" / "Last verified" for a last verified state.

## Requirement 10: Internal material stays out of the public repository
10.1 `npm run check:public` SHALL exit 1 and list each offending file when the repository holds,
tracked or not ignored: research `raw`, `review`, `meta`, `verify` or `jsonl` folders; review
results (`*_검수*.md`); run logs and prompts (`RUN_LOG_*`, `RUN_PROMPT_*`); `*_다음작업.md`; the
research guide and bundle notes (`00_설계_및_실행가이드.md`, `00_읽어주세요.md`,
`ASIDE_명령.md`, `전달_안내.md`); `*.jsonl` outside `tests/fixtures/`; `docs/HANDOFF_*.md`;
`.env` files other than `.env.example`.
10.2 WHEN the agent creates or saves a matching file THE SYSTEM SHALL run the check through the
`public-file-guard` hooks and pass the warning to the agent.
10.3 THE SYSTEM SHALL NOT edit `.gitignore` to fix a finding and SHALL NOT hide `/.kiro`.
10.4 The check SHALL pass before the public GitHub repository is created. On 2026-11-22 it
would fail: `docs/HANDOFF_20261122.md` has been tracked since commit `ca4fde9`.

## Requirement 11: Hooks are seen to run before we describe them
11.1 WHEN `lib/ingest/*`, `scripts/research/ingest*.ts` or `lib/types.ts` is saved THE SYSTEM
SHALL run `npm run --silent validate:research` through the `validate-research-ingest` hook, and
a non-zero exit SHALL reach the agent.
11.2 Before the Devpost text names a hook, each hook entry in `.kiro/hooks` (seven entries in
five files) SHALL be observed firing in a Kiro session opened at `atlas-lineage/`, with the
outcome logged in `docs/DEVLOG.md`.
11.3 THE SYSTEM SHALL provide the targets those hooks call, or log them as missing:
`scripts/validate-data.ts`, `scripts/check-i18n.ts`, `scripts/check-gitignore.mjs`,
`scripts/hooks/guard-gitignore.mjs`, `scripts/check-public-files.mjs`,
`scripts/research/ingest.ts`, and the MCP server `scripts/mcp/lineage-mcp.ts`.

## Requirement 12: Property-based tests
12.1 *For any* generated valid input, every reference in the mapped output resolves (sources,
affiliates, events, gaps).
12.2 *For any* generated input, no written fact lacks a cited Seoul Economic Daily source with
`verified_opened: true` and a passing verification record.
12.3 *For any* row, normalization changes only URL fields, is idempotent, and leaves no U+2236
or U+00B7 in URLs.
12.4 *For any* input, setting a source's `verified_opened` to false or lowering an event's
confidence never adds a loaded row (gate monotonicity).
12.5 Excerpts of exactly 200 and 300 code points are accepted; 201 and 301 are rejected.
12.6 Check mode leaves every file unchanged, and the same input gives byte-identical output.

## Decisions
### Pending (asked at the requirements stage)
- **D1: rows without a cross-review verdict.**
  - Option A: load nothing until verdicts exist. Check mode still shows what would load.
  - Option B: write rows that would otherwise become facts as "확인 중" gaps only (never as
    nodes, edges, events or archivist sentences), and turn them into facts after a
    "load as is" verdict.

### Defaults (a change needs one line in `docs/DEVLOG.md`)
- "열림" in `research/verify` does not count as `verified_opened` (4.3).
- Only Seoul Economic Daily articles are cited (`journalism-grounding.md` rule 1). Under this
  rule the in-scope research can yield at most 2 distinct facts; other gated rows can only
  become cross-checks or gap hints.
- A5 is excluded until the team decides.
