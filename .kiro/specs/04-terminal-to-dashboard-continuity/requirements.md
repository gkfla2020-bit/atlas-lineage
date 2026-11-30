# Requirements: 04 Terminal to Dashboard Continuity

## Introduction
A visitor looks a company up in the 1998 terminal (`WHOIS`, `LINEAGE`, or a source reached
from that company) and then switches to the 2026 view with `TO 2026` or the top-bar toggle.
Today the transition opens the generic 2026 arrival screen and drops the company the visitor
was following. The visitor must find the company again in the explorer.

This feature carries the last unambiguous company context from the terminal into the 2026
explorer. It does not persist the context across a reload and does not change terminal text.

Current architecture, for reference:
- `App` owns the terminal/modern mode and the morph overlay.
- `Modern2026` has an arrival layer and an explorer layer.
- `Dashboard2026` owns country/cohort filters, state filter, selected graph node and evidence tab.
- The terminal engine returns UI effects, but a successful company lookup currently returns no
  company-context effect.

## Requirements

### Requirement 1: A successful lookup establishes company context
**User story:** As a visitor, I want the application to remember the company I just inspected,
so that a later move to 2026 continues the same investigation.

#### Acceptance criteria
1. WHEN `WHOIS <company>` resolves to exactly one company, THE terminal engine SHALL emit that company's stable archive key as company context.
2. WHEN `LINEAGE <company>` resolves to exactly one company, THE terminal engine SHALL emit that company's stable archive key as company context.
3. WHEN a direct `SOURCE <doc id>` can be mapped to exactly one company, THE terminal engine SHALL emit that company's stable archive key as company context.
4. WHEN a source refers to zero or multiple companies, THE terminal engine SHALL leave the existing company context unchanged.
5. WHEN the visitor looks up several companies, THE application SHALL retain the most recently resolved company.
6. WHEN a lookup is ambiguous, unknown, or invalid, THE application SHALL leave the existing company context unchanged.

### Requirement 2: The 2026 explorer continues the same company
**User story:** As a visitor, I want the company I just inspected to be selected in 2026, so
that the transition continues the same story instead of restarting.

#### Acceptance criteria
1. WHEN a company context exists and the visitor runs `TO 2026`, THE modern view SHALL open the explorer layer with that company selected and the evidence tab visible.
2. WHEN a company context exists and the visitor uses the top-bar 2026 toggle, THE modern view SHALL apply the same selection.
3. WHEN the company is in the Korean archive, THE explorer SHALL switch to the Korea country filter and clear any state filter that hides the company.
4. WHEN the company is in the U.S. comparison corpus, THE explorer SHALL switch to the U.S. country filter, select a compatible cohort, and show the company.
5. WHEN the company has a graph node, THE explorer SHALL select a deterministic node for that company and highlight its lineage path.
6. WHEN the company has no graph node, THE explorer SHALL open without a selection and SHALL NOT show an error.

### Requirement 3: No trail keeps the existing first-visit experience
**User story:** As a visitor who goes straight to 2026, I want the current arrival experience
to remain unchanged.

#### Acceptance criteria
1. WHEN no company context exists, THE 2026 top-bar toggle SHALL open the current arrival layer.
2. WHEN no company context exists, THE modern explorer SHALL retain its existing default filters and no-selection state.
3. WHEN the visitor returns to the terminal during the same page session, THE last resolved company context SHALL remain available until another company resolves or the page reloads.
4. WHEN the page reloads, THE application SHALL start without company context.

### Requirement 4: The carried selection is visible and verifiable
**User story:** As a visitor, I want visible confirmation that 2026 continued the company I was
following.

#### Acceptance criteria
1. WHEN the explorer opens with a carried company, THE evidence panel SHALL show that company.
2. WHEN the graph is available on a wide screen, THE selected company's lineage path SHALL be highlighted and fitted into the visible graph area.
3. WHEN the viewport is narrow, THE selected company's story SHALL be visible in the mobile list/story layout.
4. THE mapping from a company key to a graph node SHALL be a pure function with unit tests for a Korean company, a U.S. company, and a company without a node.
5. THE engine context effect SHALL have unit tests for successful, ambiguous, unknown, and multi-company-source cases.
6. THE feature SHALL NOT change any terminal text or existing terminal snapshots.
7. THE feature SHALL pass `npm run verify`.

## Out of scope
- New archive data, commands, or source claims.
- Persisting company context in the URL, localStorage, or across reloads.
- Carrying context from the question card, signal view, or arrival view.
- Changing the morph animation.
- Redesigning the arrival or explorer screens.

## Design questions resolved in `design.md`
- Where company context is produced and stored.
- How a source maps to one unambiguous company.
- Which graph node represents a company on arrival.
- Whether a carried company bypasses the generic arrival layer.
