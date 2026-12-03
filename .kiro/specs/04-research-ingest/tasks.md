# Tasks: 04 Research Ingest

> **Numbering.** Two specs carry the number 04. This one was numbered 04 on 2026-11-23 and is
> deferred; `04-terminal-to-dashboard-continuity` was written on 2026-11-29 and kept 04 because it
> continues spec 01's terminal into the 2026 view. Neither folder is renamed: `docs/DEMO.md`,
> `docs/worklog/`, `docs/kiro/README.md` and the `fileMatchPattern` of
> `.kiro/steering/research-data.md` point at these paths.
>
> **Status 2026-11-30, confirmed 2026-12-03: DEFERRED, outside the submission scope.** Only 8.1
> and 8.2 are built (the public-file guard and the `.kiro` ignore guard, with their npm scripts
> and hooks); `lib/ingest/`, `data/ingest/` and the ingest script body are not built.
> `scripts/research/ingest.ts` is a stub that exits 0 so the hook and `npm run validate:research`
> do not fail. The spec stays as design material. A separate, simpler path
> (`tools/import-research.ts`, private folder only) is what the project uses today.
>
> **Boxes from 2026-12-03.** `[x]` built and checked here, `[~]` built differently, `[-]` not
> built on purpose with the reason on the line, `[ ]` open and owned by someone. Every `[-]` below
> is deferred with this spec; the task text is kept as the design the decision was made from.

**Status:** amended on 2026-11-23 for the 08:55 decision (other outlets' citations carry no
excerpt); approved by the product owner on 2026-11-23 (first approval of this file).

Design: `design.md` (approved 2026-11-23). Order: 1 → 5 make check mode complete; 8 can run at
any time; 6 and 7 matter once cross-review verdicts and the mapping table exist. No task
writes research rows to `data/` before verdicts arrive (D1 = A), and no task writes another
outlet's excerpt: such a citation carries our sentence and the research source row id (7.7).

- [-] 1. Exchange rows
  - [-] 1.1 `lib/ingest/exchange.ts`: row types; required fields, ID format, enums, dates and
    date precision, research cutoff, date kinds, input excerpt limits (200 news / 300
    official), URL checks; the reason codes listed in the design
  - [-] 1.2 `lib/ingest/normalize.ts`: U+2236 and U+00B7 in `source.url` only, change log,
    missing URLs (`null`, `""`, `"unknown"`)
  - [-] 1.3 Write property test for **P3** (normalization touches URL fields only, is
    idempotent and leaves no look-alike characters)
  - [-] 1.4 Write property test for **P6**, input part (200 / 201 news, 300 / 301 official)
  - _Requirements: 2.1–2.7, 3.1–3.4, 12.3, 12.6_
- [-] 2. Reading the research folder
  - [-] 2.1 `scripts/research/ingest.ts` in check mode: `--research-dir` / `ATLAS_RESEARCH_DIR`,
    refuse a path inside the repository, "skipped" with exit 0 when no folder is set (write
    mode exits 1), A5 excluded, fixed file list, SHA-256 of every input file
  - [-] 2.2 De-duplication across folders (`DUPLICATE_CONFLICT`) and reference resolution
    (`UNRESOLVED_REFERENCE`)
  - [-] 2.3 Opening checks from `verify/<module>/열람확인.jsonl`; verified means 열림 and 일치
  - _Requirements: 1.1–1.5, 2.2, 4.1, 4.3_
- [-] 3. Source classes and the confirmation table
  - [-] 3.1 `lib/ingest/classify.ts`: writing outlet from `publisher` (portal, archive and wire
    tags, spelling variants); the four official bodies; other official sources keyed by
    publisher, kind and host
  - [-] 3.2 `ingest --import-outlets <table.md>`: read 수록 / 미수록 and 인정 / 불인정 into
    `data/verification/publishers.json`; any other value fails (`BAD_CONFIRMATION_VALUE`);
    check mode prints the diff
  - [-] 3.3 Write property test for **P5** (a news source's class ignores the URL; a KRX KIND
    filing and a company-site copy of it are told apart)
  - _Requirements: 5.1–5.5, 12.5_
- [-] 4. Gate and buckets
  - [-] 4.1 `lib/ingest/gate.ts`: conditions (a), (b), (c); buckets 가 / 나 / 다-reopen /
    다-search, with the outlets or bodies each 나 row waits for
  - [-] 4.2 Review verdicts: read `review_verdict` lines from
    `review/<module>_검수결과_<tool>.jsonl`; convert a Markdown-only result (three ID lists);
    a row passes (c) only when every verdict is `load_as_is`
  - [-] 4.3 Write property test for **P4** (removing an excerpt match, lowering confidence or
    removing a confirmation never adds a loaded row or a fact)
  - _Requirements: 4.1–4.8, 8.3, 12.4_
- [-] 5. Load report and worklists (check mode complete)
  - [-] 5.1 `lib/ingest/report.ts`: deterministic report with IDs, codes, counts, outlet names,
    URLs and dates only
  - [-] 5.2 `--worklist-dir`: outlet confirmation table and BigKinds search list outside the
    repository, never overwriting a file (replaces the one-off helpers in the research
    folder's `_internal/tools/`)
  - [-] 5.3 Write property test for **P7** (check mode changes no file; the same input gives
    byte-identical output)
  - [-] 5.4 Run check mode on the real research folder; compare its buckets with the
    2026-11-23 preview (가 6, 나 50, 다 75 + 4) and log any difference in `docs/DEVLOG.md`
  - _Requirements: 8.1–8.6, 12.7_
- [-] 6. Data model and mapping
  - [-] 6.1 `lib/types.ts`: the optional additions in the design; `lib/archive/load.ts`
    defaults (`publisher`, `sourceClass`, `summary` read from `wireSummary`); the current
    `daewoo.json` still loads unchanged
  - [-] 6.2 `data/ingest/daewoo-map.json`: schema and an empty file (no `rights` field; an
    `outlet` citation's `excerpt` is `null`)
  - [-] 6.3 `lib/ingest/map.ts`: entities only through the mapping table (same-name candidates
    reported), events with date kinds, confirmed relations with continuity, conflicts kept,
    cross-checks, gap hints, provenance IDs, `TEXT_MISSING`, archive excerpt limits and
    editor-chosen substrings, the "re-open before demo" flag over 125 code points
  - [-] 6.4 Write property tests for **P1** (references resolve) and **P2** (facts are
    grounded), and **P6**, archive part (200 / 201 code points, 30 / 31 English words)
  - _Requirements: 5.6–5.11, 6.1–6.9, 9.1–9.2, 12.1, 12.2, 12.6_
- [-] 7. Write mode (fail closed)
  - [-] 7.1 Preconditions: verdicts present (`NO_VERDICTS`), registry present,
    no excerpt on any outlet citation (`OUTLET_EXCERPT_PUBLIC`), facts
    confirmed in the mapping table, validator passes before and after, ledger block hash
  - [-] 7.2 Writes: `daewoo.json`, the ledger's generated block,
    `data/verification/research-load-report.json`, one `docs/DEVLOG.md` line; each file
    written to a temporary name and renamed
  - [-] 7.3 Tests for every refusal code, with fixtures that use made-up companies
  - [-] 7.4 Checkpoint with the product owner: before the first `--write`, confirm that the
    verdicts are in. Until then, check mode only
  - _Requirements: 4.6, 7.1–7.7_
- [-] 8. Public-file guard and hook targets
  - [x] 8.1 `scripts/check-public-files.mjs` (`npm run check:public`), with fixture tests
  - [x] 8.2 `scripts/check-gitignore.mjs` and `scripts/hooks/guard-gitignore.mjs` (reads the
    write tool's input on STDIN and exits 2 when the resulting `.gitignore` would hide `/.kiro`) —
    both files exist, `npm run check:gitignore` runs in CI and in `npm run verify`, and
    `tests/tools/kiro-ignore.test.ts` covers the rule
  - [-] 8.3 In Kiro opened at `atlas-lineage/`, fire each of the seven hook entries once and log
    the outcome in `docs/DEVLOG.md` (the `validate:data` and `check:i18n` targets come from
    spec 02 tasks 3.2 and 8.1; the MCP server from spec 05) — not observed in two probes
    (`docs/kiro/README.md`, "What is confirmed and what is not"); the capture checklist is
    `docs/kiro/evidence/README.md`
  - _Requirements: 10.1–10.4, 11.1–11.3_
