# Tasks: 02 Lineage Graph Engine

- [ ] 1. Schema and types
  - [ ] 1.1 `lib/types.ts` and `data/schema/lineage-group.schema.json`
  - [ ] 1.2 `lib/lineage/dates.ts`: parse and compare partial dates
  - _Requirements: 1.2, 2.4_
- [ ] 2. Daewoo data (verified sources only)
  - [ ] 2.1 Collect and fetch Seoul Economic Daily articles; record title, date, URL, excerpt
  - [ ] 2.2 `data/groups/daewoo.json`: affiliates, transitions, successors, events, gaps (en + ko)
  - [ ] 2.3 `data/verification/atlas-groups.json`: 102 ATLAS group IDs read from en.sedaily.com/atlas/groups
  - [ ] 2.4 `scripts/verify-sources.ts` and first run → `data/verification/sources.json` (script written 2026-11-25, offline, reads saved article copies only; first run waits for the copies). A team check of 2026-11-24 with a network verifier passed 83 Daewoo + 40 SEC records; kept as `data/verification/team-check-2026-11-24.json` (merge of 2026-11-27).
  - _Requirements: 4.1–4.5, 7.2, 7.3, 8.1, 9.1_
- [ ] 3. Validator
  - [ ] 3.1 `lib/lineage/validate.ts` (all issue codes in design)
  - [ ] 3.2 `scripts/validate-data.ts` for the `validate-lineage-json` hook
  - [ ] 3.3 Write property test for **Property 1** (time order)
  - [ ] 3.4 Write property test for **Property 3** (sources)
  - _Requirements: 1.1–1.4, 2.1–2.4, 4.1–4.4_
- [ ] 4. Graph and snapshot
  - [ ] 4.1 `lib/lineage/graph.ts`, `findSuccessionCycles`, `traceLineage`
  - [ ] 4.2 `lib/lineage/snapshot.ts`
  - [ ] 4.3 Write property test for **Property 2** (cycles)
  - [ ] 4.4 Write property test for **Property 7** (snapshot monotonicity)
  - _Requirements: 3.1–3.3, 5.2, 5.3_
- [ ] 5. ASCII tree
  - [ ] 5.1 `lib/lineage/ascii-tree.ts` (width-aware, `[gap]` markers)
  - _Requirements: 5.4_
- [ ] 6. Modern view
  - [ ] 6.1 Year slider with Play/Pause (reduced-motion aware)
  - [ ] 6.2 React Flow graph: group → affiliates → owner at year → today's successor
  - [ ] 6.3 Affiliate cards with transitions, citation chips and "View on Sedaily ATLAS →"
  - [ ] 6.4 Timeline and Archive gaps panel
  - _Requirements: 5.1–5.5, 7.1, 8.1, 8.2_
- [ ] 7. Microfilm viewer
  - [ ] 7.1 Modal with focus trap, Esc, retrospective notice, original link
  - _Requirements: 6.1–6.3_
- [ ] 8. i18n parity
  - [ ] 8.1 `scripts/check-i18n.ts` for the `check-i18n-parity` hook
  - _Requirements: 9.1, 9.2_

## Step 2 (2026-11-23)

- [x] G1. Graph builder with path and cycle checks (`lib/graph/build.ts`, `tests/graph/build.test.ts`) — _G1_
- [x] G2. Inspector model shared with terminal summaries (`lib/graph/inspector.ts`) — _G2.3_
- [x] G3. Dark dashboard with React Flow, filters, year slider, narrow layout (`components/Dashboard2026.tsx`, `components/dash/*`) — _G2_
- [x] G4. TO 2026 morph overlay, skippable, reduced-motion fade (`components/MorphOverlay.tsx`, `tests/terminal/morph.test.ts`) — _G3_
