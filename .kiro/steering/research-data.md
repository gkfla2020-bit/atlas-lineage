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
1. At least one source it cites is verified: its opening check in `research/verify` says
   "열림" and its excerpt check says "일치". Neither `verified_opened: true` nor "열림"
   alone counts (decided 2026-11-23). Only verified sources are carried as citations.
2. For events, `confidence` is `high` or `medium`.
3. Cross-review classified the row as "load as is". Until verdicts exist, nothing from the
   research is written to the repository; check mode only previews (decision D1,
   2026-11-23).

Rows that fail stay out and are listed in the load report with the reason. Any change to the
gate is one line in `docs/DEVLOG.md`.

Passing the gate is necessary, not sufficient. A row becomes a fact in `data/groups/` only
with an accepted source under `journalism-grounding.md` rule 1 (a Seoul Economic Daily
article, an article by an outlet a person confirmed as listed in BigKinds, or an official
record) and a passing `verify:sources` record. Other sources that pass the gate may only
become `crossChecks` or gap search hints.

Another outlet's excerpt is never written to the repository (decision of 2026-11-23 08:55,
replacing the earlier rights gate). Such a citation is written without an excerpt: our own
sentence from the human-checked mapping table, plus the research source row id as the link
to the private excerpt. The BigKinds terms check is not a condition for writing it.

## 3. Source classes
- Classify a source by the outlet or body that wrote it (the `publisher` field), never by
  the URL's domain. Naver or Daum copies and archive tags count as the original outlet; a
  wire story carried by another outlet counts as the wire service's.
- Outlet listing comes only from the person-filled confirmation table. An empty entry means
  "확인 필요": the source supports nothing yet.
- Official sources: the KFTC, DART, courts and the Official Gazette are accepted as such.
  Any other official source (KRX KIND filings, other government agencies, company copies,
  press releases) counts only where the confirmation table marks it "인정" under
  `journalism-grounding.md` rule 1; "불인정" or an empty entry supports nothing. For a
  filing, the disclosure system that published it decides, so the URL may be read to tell
  a KRX KIND or DART filing from a copy on the company's own website.

## 4. Date kinds
- Every exchange date has a kind: `announced`, `contract`, `approval`, `closing`, `passed`,
  `promulgated`, `effective`, `applied`, `repealed`, `registered`, `postponed` or `unknown`.
- Keep each kind as its own dated record. Never merge two kinds into one date, and never
  replace `unknown` with a guess.

## 5. URL characters
- Some research URLs contain look-alike characters: `∶` (U+2236) for `:` and `·` (U+00B7)
  for `.`. Replace them in URL fields only and log every change (row id, before, after).
  Never touch `·` in names or text.
- `null`, `""` and `"unknown"` URLs are missing. A source without a URL cannot be cited.

## 6. Excerpts
- Input check: exchange excerpts (`excerpt_original`) are at most 200 characters for news
  and 300 for official documents (`official_*`, `court`), counted in Unicode code points.
  Longer rows are rejected, not trimmed.
- In `data/groups/` the archive limits of `journalism-grounding.md` rule 1 apply: other
  outlets carry no excerpt (our own sentence only; the excerpt stays in the private research
  folder); Seoul Economic Daily and official records, 200 characters in Korean or 30 words
  in English. Code never shortens an excerpt to fit; an editor picks a verbatim part.
- Excerpts over 125 characters were matched by a tool's judgment. A person opens the
  original again before such a source is used in the demo.

## 7. Conflicts and relations
- When sources disagree, keep every claim with its source. Code never picks a value; only a
  person with a source resolves it.
- Keep `continuity` (`same_legal_entity`, `business_only`, `partial`, `unknown`). A company
  that keeps the legal entity and one that only keeps the business are different relations.

## 8. Records and wording
- One line per load decision in `docs/DEVLOG.md`: date, what changed, why, affected IDs.
- New sources go to `data/notes/daewoo-source-ledger.md` in its existing table format.
- Anything not loaded or not verified uses the existing wording: "확인 중" / "Being
  verified", and "마지막 확인" / "Last verified" for a last verified state.
