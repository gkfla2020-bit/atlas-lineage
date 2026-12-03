# Tasks: 02 Lineage Graph Engine

> Status 2026-11-30, re-checked 2026-12-03: reconciled with the repository (evidence on each line). `[x]` done, `[~]` built under another name or in part, `[-]` not built on purpose with the reason on the line, `[ ]` open. Several files named below were never created; the function lives elsewhere (see each line).

- [~] 1. Schema and types
  - [~] 1.1 `lib/types.ts` and `data/schema/lineage-group.schema.json` — `lib/types.ts` is in place; `data/schema/lineage-group.schema.json` was never written, and `data/groups/daewoo.json` has a `$schema` reference to it that points at nothing
  - [x] 1.2 `lib/lineage/dates.ts`: parse and compare partial dates — `lib/lineage/dates.ts` (`parsePartialDate`, `comparePartialDates`, `yearOf`); covered indirectly, no dedicated test file
  - _Requirements: 1.2, 2.4_
- [x] 2. Daewoo data (verified sources only)
  - [x] 2.1 Collect and fetch Seoul Economic Daily articles; record title, date, URL, excerpt — `data/groups/daewoo.json` (83 sources), `scripts/research/fetch-articles.ts`, `data/notes/daewoo-source-ledger.md`
  - [x] 2.2 `data/groups/daewoo.json`: affiliates, transitions, successors, events, gaps (en + ko) — 18 affiliates, 87 events, 21 gaps, en and ko; parity by `scripts/check-i18n.ts`
  - [x] 2.3 `data/verification/atlas-groups.json`: 102 ATLAS group IDs read from en.sedaily.com/atlas/groups — `data/verification/atlas-groups.json` (102 ids)
  - [x] 2.4 `scripts/verify-sources.ts` and first run → `data/verification/sources.json` (script written 2026-11-25, offline, reads saved article copies only; first run waits for the copies). A team check of 2026-11-24 with a network verifier passed 83 Daewoo + 40 SEC records; kept as `data/verification/team-check-2026-11-24.json` (merge of 2026-11-27). — `scripts/verify-sources.ts`, `tests/tools/verify-sources.test.ts`, first run recorded in `data/verification/sources.json` (checked 2026-11-30)
  - _Requirements: 4.1–4.5, 7.2, 7.3, 8.1, 9.1_
- [~] 3. Validator
  - [~] 3.1 `lib/lineage/validate.ts` (all issue codes in design) — the validator lives in `scripts/validate-data.ts` (`validatePublic`, `checkEvents`), not `lib/lineage/validate.ts`; `tests/data/validate.test.ts`
  - [x] 3.2 `scripts/validate-data.ts` for the `validate-lineage-json` hook — `scripts/validate-data.ts`, `npm run validate:data`, hook `validate-lineage-json`
  - [~] 3.3 Write property test for **Property 1** (time order) — example tests in `tests/data/validate.test.ts`; no fast-check property for time order
  - [~] 3.4 Write property test for **Property 3** (sources) — source and citation properties in `tests/properties/citations.test.ts` and `tests/archivist/compiler-properties.test.ts`
  - _Requirements: 1.1–1.4, 2.1–2.4, 4.1–4.4_
- [~] 4. Graph and snapshot
  - [~] 4.1 `lib/lineage/graph.ts`, `findSuccessionCycles`, `traceLineage` — `lib/graph/build.ts` (`buildGraph`, `pathFor`, `hasCycle`), `lib/archive/trace-path.ts`; not `lib/lineage/graph.ts`
  - [~] 4.2 `lib/lineage/snapshot.ts` — `lib/lineage/state.ts` (`stateAt`, `groupExists`); not `snapshot.ts`
  - [~] 4.3 Write property test for **Property 2** (cycles) — example test "has no cycles" in `tests/graph/build.test.ts`; no property test
  - [-] 4.4 Write property test for **Property 7** (snapshot monotonicity) — not written; the
    year order is checked by example tests in `tests/graph/build.test.ts` and `tests/data/validate.test.ts`, and no randomised check of monotonicity exists
  - _Requirements: 3.1–3.3, 5.2, 5.3_
- [~] 5. ASCII tree
  - [~] 5.1 `lib/lineage/ascii-tree.ts` (width-aware, `[gap]` markers) — built in `lib/timemachine/screen.ts`, `tui.ts` with `[GAP]` markers; `tests/timemachine/screen.test.ts`
  - _Requirements: 5.4_
- [~] 6. Modern view
  - [x] 6.1 Year slider with Play/Pause (reduced-motion aware) — `frontend/components/Dashboard2026.tsx` (slider, play and pause)
  - [x] 6.2 React Flow graph: group → affiliates → owner at year → today's successor — `frontend/components/dash/LineageFlow.tsx`, `LineageGraph.tsx` (React Flow); `tests/graph/build.test.ts`
  - [~] 6.3 Affiliate cards with transitions, citation chips and "View on Sedaily ATLAS →" — `frontend/components/CompanyPanel.tsx` has the ATLAS link; citation chips and transitions not verified
  - [x] 6.4 Timeline and Archive gaps panel — `frontend/components/dash/InspectorPanel.tsx`, `EventStrip.tsx` (gaps tab)
  - _Requirements: 5.1–5.5, 7.1, 8.1, 8.2_
- [~] 7. Microfilm viewer
  - [~] 7.1 Modal with focus trap, Esc, retrospective notice, original link — `frontend/components/Microfilm.tsx` has Esc, initial focus, the retrospective label and the original link; a real focus trap is not built and nothing tests it
  - _Requirements: 6.1–6.3_
- [x] 8. i18n parity
  - [x] 8.1 `scripts/check-i18n.ts` for the `check-i18n-parity` hook — `scripts/check-i18n.ts`, `npm run check:i18n`, hook `check-i18n-parity`
  - _Requirements: 9.1, 9.2_

## Step 2 (2026-11-23)

- [x] G1. Graph builder with path and cycle checks (`lib/graph/build.ts`, `tests/graph/build.test.ts`) — _G1_
- [x] G2. Inspector model shared with terminal summaries (`lib/graph/inspector.ts`) — _G2.3_
- [x] G3. Dark dashboard with React Flow, filters, year slider, narrow layout (`components/Dashboard2026.tsx`, `components/dash/*`) — _G2_
- [x] G4. TO 2026 morph overlay, skippable, reduced-motion fade (`components/MorphOverlay.tsx`, `tests/terminal/morph.test.ts`) — _G3_
