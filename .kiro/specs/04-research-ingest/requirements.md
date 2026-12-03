# Requirements: 04 Research Ingest

**Status:** approved by the product owner on 2026-11-23, after that day's decisions 1–5;
amended the same day with decisions 6–7 (listed at the end); amended on 2026-11-23 for the
08:55 decision (other outlets' citations carry no excerpt; requirements 5.8, 5.9, 7.7, 12.6
and decisions 4, 7, 8); re-approved by the product owner on 2026-11-23 after that amendment.

## Introduction
On 2026-11-22 a deep-research run delivered Daewoo lineage findings as JSON Lines in an
exchange format (sources, entities, events, relations, conflicts, open items, UI conventions).
The ingest validates those rows, applies a first-load gate and maps what survives into the
existing data model (`lib/types.ts`), so `data/groups/daewoo.json` and
`data/notes/daewoo-source-ledger.md` gain only what the archive's rules allow. The research
folder itself stays outside the repository.

Rules in force: `.kiro/steering/research-data.md` for the exchange rows;
`journalism-grounding.md` (rule 1: accepted sources and excerpt limits), `product.md`,
spec 02's validator and the source ledger for anything written to the repository. Where
they disagree, the repository rules win.

### Scope of version 1
- Inputs: `<research dir>/jsonl/<module>/<type>.jsonl` for modules A1, A2a, A2b, A3, A4 and
  the reinforcement folders A3R (A3 + A3R rows) and A2R (A2a + A2b + A2R rows); the opening
  checks in `<research dir>/verify/<module>/열람확인.jsonl`; the person-filled outlet
  confirmation table; cross-review verdicts once they exist.
- Excluded: module A5 (SK hynix). It ran before the team decision due on 2026-11-24, and the
  product scope is Daewoo only.
- Not in scope: fetching or verifying articles (spec 02, `verify:sources`), UI changes (specs
  01 and 02), translating excerpts or titles, searching BigKinds (a person does it).

### Measured input (2026-11-23 rules, in-scope modules, before cross-review)
| Item | Count |
|---|---|
| Unique rows | 800 (317 sources, 96 entities, 189 events, 34 relations, 43 conflicts, 75 open items, 46 UI conventions) |
| Rows repeated across folders | 408 identical, 0 with different content |
| References that do not resolve | 1 (`A1-CON-NNNN` → `A1-SRC-NNNN`) |
| URLs with look-alike characters / without a URL | 33 / 8 |
| Excerpts over the input limits (200 news / 300 official) | 0 |
| Sources by class | Seoul Economic Daily 10 · other news outlets 230 (61 outlets, listing not yet confirmed) · official records of the KFTC and courts 10 · other official 18 (9 KRX KIND filings marked accepted; 9 marked not accepted: company-site copies, library guides, a standards body) · not news or official 49 |
| Sources verified (excerpt found verbatim, "일치") | 73 (other outlets 61, Seoul Economic Daily 4, KFTC and courts 3, other official 4 (all marked not accepted), other 1) |
| Verified excerpts over 125 characters | 2, neither supporting an event below |
| Events with confidence high or medium | 135 rows |
| (가) supported now by a verified Seoul Economic Daily or accepted official source | 6 rows (5 distinct events) |
| (나) supported once an outlet's listing is confirmed | 50 rows |
| (다) need a person: re-open the original first / search BigKinds | 75 / 4 rows |
| Other-outlet excerpts over 200 characters when the title is counted too (stricter reading) | 0 |
| Cross-review verdicts | none yet |

Every row in (가) and (나) still needs a "load as is" verdict before it can be written.

### Glossary
- **Exchange row**: one JSON object in a research `.jsonl` file.
- **Research dir**: the research folder outside the repository, given by configuration.
- **Gate**: the first-load conditions (a), (b), (c) in Requirement 4.
- **Verified source**: a source whose opening check says "열림" with excerpt check "일치".
- **Accepted source**: a source class that may support a fact (`journalism-grounding.md`
  rule 1): Seoul Economic Daily, a news outlet a person confirmed as listed in BigKinds, or an
  official record of the KFTC, DART, a court or the Official Gazette.
- **Outlet confirmation table**: the person-filled table of outlets and their BigKinds listing,
  kept outside the repository.
- **Fact**: a record shown as true in the archive: affiliate, transition, successor or
  timeline event.
- **Mapping table**: a committed file that links exchange IDs to archive IDs and holds the
  editor-written texts, written or confirmed by a person.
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
news and other kinds, or 300 for `official_*` and `court` sources (input limit).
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
**User story:** As the product owner, I want only reviewed rows backed by verified sources to
load, so that the archive never shows an unverified claim.

4.1 THE SYSTEM SHALL pass a row only when (a) at least one source it cites is verified (its
opening check says "열림" and its excerpt check says "일치"), (b) for events, `confidence`
is `high` or `medium`, and (c) the cross-review classified the row "load as is".
4.2 WHEN a row passes THE SYSTEM SHALL carry only its verified sources as citations.
4.3 THE SYSTEM SHALL NOT count a researcher's `verified_opened: true`, or an opening check of
"열림" without an excerpt match, as verified.
4.4 For relations, which carry no confidence, THE SYSTEM SHALL apply conditions (a) and (c).
4.5 THE SYSTEM SHALL read condition (c) from per-row verdict records in the format the design
proposes (shared with Bill X-Ray): `load_as_is`, `load_after_fix` or `re_research`. A row
without a verdict fails (c).
4.6 WHILE no verdict file exists THE SYSTEM SHALL refuse to write research rows in write mode,
and check mode SHALL show which rows would load once marked "load as is" (decision D1 = A).
4.7 THE SYSTEM SHALL list every excluded row in the load report with every condition it fails.
4.8 Every change to the gate SHALL be recorded as one line in `docs/DEVLOG.md` (date, change,
reason, affected IDs).

## Requirement 5: Accepted sources decide what becomes a fact
**User story:** As a reader, I want every fact to link to a source the archive accepts, so
that I can open it and find the quoted words.

5.1 THE SYSTEM SHALL write a gated row as a fact only when at least one supporting citation is
an accepted source with a passing record in `data/verification/sources.json`.
5.2 THE SYSTEM SHALL classify a source by the outlet or body that wrote it (the `publisher`
field), never by the URL's domain. A Naver or Daum copy and an archive tag count as the
original outlet; a wire story carried by another outlet counts as the wire service.
5.3 THE SYSTEM SHALL take an outlet's BigKinds listing only from the outlet confirmation table
(values `수록` / `미수록`). An empty entry SHALL mean "확인 필요": the outlet's articles SHALL
NOT support a fact, and the load report SHALL count the rows waiting for that outlet.
5.4 THE SYSTEM SHALL accept as official records the records of the KFTC, DART, the courts and
the Official Gazette, and any other official source the confirmation table marks `인정`. The
table applies the rule of `journalism-grounding.md` rule 1: disclosures, public notices,
judgments and resolutions that KRX KIND or a government agency publishes as required by law
are accepted; press releases and promotional material of companies and public institutions,
and filings copied to a company's own website, are not. An entry marked `불인정` or left
empty SHALL support no fact; an empty entry counts as "확인 필요".
5.5 THE SYSTEM SHALL NOT guess an outlet's listing or an official body's acceptance.
5.6 WHERE the mapping table links a gated row that is not supported by an accepted source to
an existing event THE SYSTEM SHALL add its verified sources to that event's `crossChecks`
(publisher, title, date, URL, note, checked at).
5.7 WHERE the mapping table links a row to an existing gap THE SYSTEM SHALL add only the
search terms written in the mapping table to that gap, never claim text.
5.8 THE SYSTEM SHALL keep a citation excerpt written to `data/groups/` within its archive
limit: a Seoul Economic Daily article or an official record, 200 code points in Korean or
30 words in English. Code SHALL NOT shorten an excerpt; an over-limit excerpt waits
(`EXCERPT_TOO_LONG_FOR_ARCHIVE`) for an editor to choose a verbatim part in the mapping
table, which the ingest SHALL check is a substring of the verified excerpt. THE SYSTEM
SHALL NOT write an excerpt on a citation of another outlet's article (a wire story carried
on sedaily.com counts as the wire service's); the verbatim excerpt stays in the private
research folder.
5.9 THE SYSTEM SHALL NOT translate another outlet's excerpt. Each citation of another outlet
SHALL carry no excerpt and SHALL carry our own sentence in English and Korean from the
human-checked mapping table, with the research source row id as the link to the private
excerpt, shown on every screen with the publisher, date, original title and link
(`TEXT_MISSING` until written). The sentence states no more than the private excerpt says.
5.10 WHERE a written fact's supporting excerpt is longer than 125 code points THE SYSTEM SHALL
flag it "re-open before demo" in the load report, and the demo path SHALL use it only after
a person's re-check is recorded.
5.11 THE SYSTEM SHALL NOT write a fact dated after the publication date of its own source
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
7.4 THE SYSTEM SHALL write new accepted sources to a generated section of the ledger, in the
ledger's table format, and SHALL never change the hand-written sections.
7.5 IF the generated ledger section was edited by hand since the last write THEN THE SYSTEM
SHALL stop and report it.
7.6 WHEN a write run completes THE SYSTEM SHALL append one line to `docs/DEVLOG.md`: date,
counts loaded and excluded, affected IDs, report path.
7.7 THE SYSTEM SHALL write another outlet's citation without an excerpt: our sentence from
the human-checked mapping table plus the research source row id as the link. IF a write
would add another outlet's excerpt THEN THE SYSTEM SHALL refuse it (`OUTLET_EXCERPT_PUBLIC`).
The BigKinds terms check is not a condition for the write (decision 8).

## Requirement 8: Load report and worklists
8.1 THE SYSTEM SHALL print a summary in check mode and, in write mode, save the report to
`data/verification/research-load-report.json`.
8.2 THE SYSTEM SHALL count, per module and type: rows read, duplicates, valid, rejected by
reason, URL normalizations, gate results per condition, facts, cross-checks, gap hints,
unmatched entities and conflicts.
8.3 THE SYSTEM SHALL sort high and medium events into (가) supported now, (나) waiting for an
outlet or official body (named), and (다) needing a person (re-open the original, or search
BigKinds), with the same counting rules as the 2026-11-23 preview.
8.4 THE SYSTEM SHALL put only IDs, reason codes, counts, outlet names, URLs and dates in the
report, never excerpts, titles or other text from the research.
8.5 WHERE `--worklist-dir` names a directory outside the repository THE SYSTEM SHALL write
the outlet confirmation table and the BigKinds search list there, and SHALL NOT overwrite an
existing file.
8.6 THE SYSTEM SHALL produce byte-identical output for the same input.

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
`ASIDE_명령.md`, `전달_안내.md`); the worklists (`빅카인즈_*.md`); anything under an
`_internal/` folder; `*.jsonl` outside `tests/fixtures/`; `docs/HANDOFF_*.md`; `.env` files
other than `.env.example`. The check also reads file contents and lists each file and line that
holds a local drive path, a home-folder path, a private `_internal/` file name or e-mail-shaped
text, and, when `ATLAS_RESEARCH_DIR` is set, each match of the private pattern list kept outside
the repository. It never prints the matched text.
10.2 WHEN the agent creates or saves a matching file THE SYSTEM SHALL run the check through the
`public-file-guard` hooks and pass the warning to the agent.
10.3 THE SYSTEM SHALL NOT edit `.gitignore` to fix a finding and SHALL NOT hide `/.kiro`.
10.4 The check SHALL pass before the public GitHub repository is created. (On 2026-11-23,
with the product owner's approval, `docs/HANDOFF_20261122.md` was removed from the history
and `docs/HANDOFF_*.md` is ignored.)

## Requirement 11: Hooks are seen to run before we describe them
11.1 WHEN `lib/ingest/*`, `scripts/research/ingest*.ts` or `lib/types.ts` is saved THE SYSTEM
SHALL run `npm run --silent validate:research` through the `validate-research-ingest` hook, and
a non-zero exit SHALL reach the agent.
11.2 Before the Devpost text names a hook, each hook entry in `.kiro/hooks` (seven entries in
five files when this requirement was written; 13 entries in 10 files on 2026-12-03, after
the hooks of specs 01, 02 and 06 landed) SHALL be observed firing in a Kiro session opened
at `atlas-lineage/`, with the outcome logged in `docs/DEVLOG.md`.
11.3 THE SYSTEM SHALL provide the targets those hooks call, or log them as missing:
`scripts/validate-data.ts`, `scripts/check-i18n.ts`, `scripts/check-gitignore.mjs`,
`scripts/hooks/guard-gitignore.mjs`, `scripts/check-public-files.mjs`,
`scripts/research/ingest.ts`. The MCP server `scripts/mcp/lineage-mcp.ts` is spec 05's; if it
is not built by 2026-11-30, the `lineage-archive` entry is removed from
`.kiro/settings/mcp.json` before submission.

## Requirement 12: Property-based tests
12.1 *For any* generated valid input, every reference in the mapped output resolves (sources,
affiliates, events, gaps).
12.2 *For any* generated input, no written fact lacks a verified, accepted source with a passing
verification record.
12.3 *For any* row, normalization changes only URL fields, is idempotent, and leaves no U+2236
or U+00B7 in URLs.
12.4 *For any* input, removing an excerpt match, lowering an event's confidence or removing an
outlet's confirmation never adds a loaded row or a fact (monotonicity).
12.5 *For any* source, changing only its URL's domain (or moving it to a Naver or Daum copy)
never changes its class; changing the writing outlet can.
12.6 Boundaries: input excerpts of exactly 200 (news) and 300 (official) code points are
accepted and 201 and 301 rejected; archive limits accept 200 code points (excerpt for Seoul
Economic Daily and official records in Korean) and 30 English words, and reject 201 and 31.
An excerpt on another outlet's citation is always rejected.
12.7 Check mode leaves every file unchanged, and the same input gives byte-identical output.

## Decisions (2026-11-23, product owner)
1. **D1 = A.** Nothing from the research is written until cross-review verdicts arrive; check
   mode previews what would load.
2. **Accepted sources:** Seoul Economic Daily articles, articles by BigKinds-listed outlets
   (by the outlet that wrote the story, confirmed by a person), official records of the KFTC,
   DART, courts and Official Gazette. Everything else: date cross-checks and search hints.
3. **Verification:** only "일치" counts. Excerpts over 125 characters are re-opened by a person
   before demo use.
4. **Excerpt limits:** Seoul Economic Daily and official records, 200 characters in Korean
   or 30 words in English. (The earlier 200-character limit for other outlets is superseded
   by decision 8.)
5. **Recount:** see "Measured input". The outlet confirmation table and the BigKinds search
   list are kept outside the repository.
6. **Official records:** disclosures, public notices, judgments and resolutions that KRX KIND
   or a government agency publishes as required by law are accepted; press releases and
   promotional material of companies and public institutions are not (5.4). The confirmation
   table records each source; the product owner can correct it.
7. **Other outlets' excerpts:** (superseded by decision 8) written only after the product
   owner confirms the rights for the public repository.
8. **Other outlets' citations carry no excerpt (2026-11-23 08:55, amended; re-approved
   2026-11-23):** the public repository and screens show publisher, date, title, link and
   our own sentence. The verbatim excerpt (title and excerpt within 200 characters) stays in
   the private research folder, linked by research source row id. The BigKinds terms check
   is no longer a condition for writing (5.8, 5.9, 7.7). Old git history keeps the excerpts
   it already holds.

A5 stays excluded until the team decides.
