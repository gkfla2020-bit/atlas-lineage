# Requirements: 04 Terminal to Dashboard Continuity

## Introduction
A visitor looks a company up in the 1998 terminal (WHOIS, LINEAGE, SOURCE) and then switches
to the 2026 view with `TO 2026` or the top-bar toggle. Today the 2026 dashboard always opens
on the same default company, so the visitor's trail is lost at the moment the product
promises to continue it. This feature carries the company the visitor was looking at into the
2026 dashboard.

Current behavior, for reference: `components/Dashboard2026.tsx` starts with the selection
`o:daewoo-shipbuilding`; the terminal does not pass any company to the mode switch effect.

## Requirements

### Requirement 1: The looked-up company stays selected
**User story:** As a visitor, I want the company I just looked up to be selected when the
2026 view opens, so that I continue the same story instead of starting over.

#### Acceptance criteria
1. WHEN a visitor has looked up a company in the terminal with WHOIS, LINEAGE or SOURCE and then runs `TO 2026`, THE dashboard SHALL open with that company selected and its evidence panel showing.
2. WHEN the visitor switches to the 2026 view with the top-bar toggle instead of `TO 2026`, THE dashboard SHALL apply the same selection.
3. WHEN the visitor looks up several companies, THE dashboard SHALL select the one looked up last.
4. WHEN the looked-up company is one of the U.S. comparison companies and the graph contains its node, THE dashboard SHALL select that node.

### Requirement 2: Nothing changes when there is no trail
**User story:** As a first-time visitor who goes straight to 2026, I want the dashboard to open
as it does today.

#### Acceptance criteria
1. WHEN no company has been looked up in the terminal session, THE dashboard SHALL open with the current default selection.
2. IF the looked-up company has no node in the 2026 graph (for example a recorded gap), THEN THE dashboard SHALL open with the default selection and SHALL NOT show an error.

### Requirement 3: The selection is visible
**User story:** As a visitor, I want to see that the selected company is the one I came with.

#### Acceptance criteria
1. WHEN the dashboard opens with a carried-over company, THE selected node SHALL be inside the visible area of the graph, with its lineage path highlighted, by the time the morph overlay ends.
2. WHEN the carried-over company would be hidden by the current country or cohort filter, THE dashboard SHALL show the company anyway by resetting the filters that hide it.

### Requirement 4: Verifiable and safe
**User story:** As a maintainer, I want the behavior covered by tests and no change to the
terminal output.

#### Acceptance criteria
1. THE mapping from a looked-up company to a dashboard node SHALL be a pure function with unit tests, including a company without a node and a U.S. company.
2. THE feature SHALL NOT change any terminal output, so the existing terminal snapshot tests SHALL still pass unchanged.
3. THE feature SHALL pass `npm run verify`.

## Out of scope
- New data or new commands.
- Changing the morph animation.

## Open questions for design
- Where the terminal session should keep the "last looked-up company" (session state versus the mode effect payload).
- How the dashboard maps a company record to a graph node id.
