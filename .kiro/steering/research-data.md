---
inclusion: fileMatch
fileMatchPattern: ["lib/ingest/**/*", "scripts/research/**/*", "lib/types.ts", "data/**/*", ".kiro/specs/04-research-ingest/**/*"]
---

# Research data rules (deep-research ingest)

These rules cover code and data that read the deep-research exchange files (Daewoo lineage
research, 2026-11-22). They add to `journalism-grounding.md`, `product.md` and
`data/notes/daewoo-source-ledger.md`. Where they disagree, those files win.

## 1. Exchange format (input contract)
- Input is JSON Lines: one object per line, each with `type` and `id`. Types: `source`,
  `entity`, `event`, `relation`, `conflict`, `open_item`, `ui_convention`.
- IDs are `<module>-<TYPE>-<four digits>` (`A2a-EVT-0001`), where TYPE is SRC, ENT, EVT, REL,
  CON, OPN or UIC. Fields ending in `_ids`, `from_entity`, `to_entity`, `event_id` and
  `claims[].source_id` hold IDs of rows in the same input.
- Dates are `YYYY-MM-DD`, `YYYY-MM`, `YYYY` or `"unknown"`, with `date_precision` (`day`,
  `month`, `year`, `unknown`). A missing value is `null`.
- The research folder lives outside this repository and is read through a configured path.
  Never copy raw reports, review packets, run logs, the research guide or exchange files into
  the repository: they hold long excerpts and team members' names.
- Research rows reach `data/` only through the ingest's single mapping module. Do not
  hand-copy a research row into a data file.

## 2. First-load gate
A row is loaded only when all three hold:
1. At least one source it cites has `verified_opened: true` in its exchange row. Only those
   sources are carried as citations. A later "열림" result in `research/verify` does not count
   until the team decides so (logged in `docs/DEVLOG.md`).
2. For events, `confidence` is `high` or `medium`.
3. Cross-review classified the row as "load as is".

Rows that fail stay out and are listed in the load report with the reason. Any change to the
gate is one line in `docs/DEVLOG.md`.

Passing the gate is necessary, not sufficient. A row becomes a fact in `data/groups/` only
under `journalism-grounding.md`: a Seoul Economic Daily citation with a passing
`verify:sources` record. Other sources that pass the gate may only become `crossChecks` or
gap search hints.

## 3. Date kinds
- Every exchange date has a kind: `announced`, `contract`, `approval`, `closing`, `passed`,
  `promulgated`, `effective`, `applied`, `repealed`, `registered`, `postponed` or `unknown`.
- Keep each kind as its own dated record. Never merge two kinds into one date, and never
  replace `unknown` with a guess.

## 4. URL characters
- Some research URLs contain look-alike characters: `∶` (U+2236) for `:` and `·` (U+00B7)
  for `.`. Replace them in URL fields only and log every change (row id, before, after).
  Never touch `·` in names or text.
- `null`, `""` and `"unknown"` URLs are missing. A source without a URL cannot be cited.

## 5. Excerpts
- Exchange excerpts (`excerpt_original`) are at most 200 characters for news and 300 for
  official documents (`official_*`, `court`), counted in Unicode code points. Longer rows are
  rejected, not trimmed.
- This limit applies to research input only. A citation excerpt in `data/groups/` keeps the
  existing limit (spec 02, validator code `EXCERPT_LENGTH`) and stays verbatim.

## 6. Conflicts and relations
- When sources disagree, keep every claim with its source. Code never picks a value; only a
  person with a source resolves it.
- Keep `continuity` (`same_legal_entity`, `business_only`, `partial`, `unknown`). A company
  that keeps the legal entity and one that only keeps the business are different relations.

## 7. Records and wording
- One line per load decision in `docs/DEVLOG.md`: date, what changed, why, affected IDs.
- New sources go to `data/notes/daewoo-source-ledger.md` in its existing table format.
- Anything not loaded or not verified uses the existing wording: "확인 중" / "Being
  verified", and "마지막 확인" / "Last verified" for a last verified state.
