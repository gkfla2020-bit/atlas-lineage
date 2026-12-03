# Tasks: 04 Terminal to Dashboard Continuity

> **Numbering.** Two specs carry the number 04. `04-research-ingest` took 04 on 2026-11-23 and is
> deferred; this one was written on 2026-11-29 and kept 04 because it continues spec 01's terminal
> into the 2026 view. The folders are not renamed, because `docs/DEMO.md`, `docs/worklog/` and
> `docs/kiro/README.md` link to these paths.
>
> Status 2026-11-30: all tasks done; merged as PR #68. Re-checked 2026-12-03: every box below is
> built in the repository (`lib/graph/focus.ts`, `tests/terminal/continuity.test.ts`,
> `tests/graph/focus.test.ts`), and `npm test` passes.
>
> Boxes: `[x]` built and checked, `[~]` built differently, `[-]` not built on purpose with the
> reason on the line, `[ ]` open.

- [x] 1. Company-context effect in the terminal engine
  - [x] 1.1 Add `company-context` to `Effect` with a stable `companyKey`.
  - [x] 1.2 Emit it after an unambiguous `WHOIS` or `LINEAGE` lookup.
  - [x] 1.3 Derive a source's company-key set from cited events and emit only for exactly one key.
  - [x] 1.4 Preserve all existing output lines and menus.
  - _Requirements: 1.1–1.6, 4.5–4.6_

- [x] 2. Pure graph focus mapping
  - [x] 2.1 Add `focusNodeForCompany(graph, companyKey)` in `lib/graph/focus.ts`.
  - [x] 2.2 Prefer an outcome node, otherwise the latest year and deterministic id.
  - [x] 2.3 Add tests for Korean, U.S., reordered and missing-node cases.
  - _Requirements: 2.5–2.6, 4.4_

- [x] 3. Carry context through the browser adapter and App
  - [x] 3.1 Add `onCompanyContext` to `Terminal1998` and consume the new effect.
  - [x] 3.2 Store `lastCompanyKey` in `App` memory.
  - [x] 3.3 Route terminal `TO 2026` and the top-bar 2026 toggle through the context-aware transition.
  - [x] 3.4 Keep signal-view modern entry generic and keep context across terminal/modern round trips in the same page session.
  - _Requirements: 1.5, 2.1–2.2, 3.1–3.4_

- [x] 4. Initialize the 2026 explorer from company context
  - [x] 4.1 Add `initialCompanyKey` to `Modern2026` and bypass arrival only when it exists.
  - [x] 4.2 Add `initialCompanyKey` to `Dashboard2026`.
  - [x] 4.3 Derive initial country/cohort/state filters without hiding the company.
  - [x] 4.4 Apply the graph focus once, show the evidence tab, and leave later selection to the user.
  - [x] 4.5 Confirm the existing selected-path fit works on wide screens and the story is visible on narrow screens.
  - _Requirements: 2.1–2.6, 4.1–4.3_

- [x] 5. Engine behavior tests
  - [x] 5.1 Test successful Korean and U.S. `WHOIS`/`LINEAGE` effects.
  - [x] 5.2 Test unknown and ambiguous lookups emit no context.
  - [x] 5.3 Test `sed-10097618` emits `daewoo-motor`.
  - [x] 5.4 Test multi-company `sed-12500036` emits no context.
  - [x] 5.5 Assert command text remains unchanged by comparing output before/after the effect expectation.
  - _Requirements: 1.1–1.6, 4.5–4.6_

- [x] 6. Verification and evidence
  - [x] 6.1 Run targeted typecheck and continuity/focus tests.
  - [x] 6.2 Run `npm run verify`.
  - [x] 6.3 Manually verify Korean, U.S., no-context and narrow-screen paths.
  - [x] 6.4 Re-measure the storyboard's `TO 2026` scene and record whether the selected company is visible by morph completion.
  - [x] 6.5 Add a worklog with problem, Why, options, decision, hypothesis, validation and remaining limits.
  - [x] 6.6 Update `docs/kiro/README.md` with the completed spec 04 evidence only after verification.
  - _Requirements: 3.1–3.4, 4.1–4.7_
