# Design: 04 Terminal to Dashboard Continuity

## Overview

The feature carries one stable company key across an in-page mode transition. The terminal
engine remains isomorphic and emits context as a UI effect. `App` owns the transient context.
The 2026 components consume it as initial state and keep their existing local interaction
state after the handoff.

```mermaid
flowchart LR
  C[WHOIS / LINEAGE / SOURCE] --> E[terminal engine]
  E -->|company-context effect| T[Terminal1998 adapter]
  T --> A[App.lastCompanyKey]
  A -->|TO 2026 or top-bar toggle| M[Modern2026]
  M -->|context exists| D[Dashboard2026 explorer]
  D --> F[focusNodeForCompany]
  F --> S[selected node + evidence + fit path]
  A -->|no context| R[existing arrival layer]
```

## Current architecture correction

The first requirements draft described a fixed default company. The current product has since
changed:

- `Modern2026` opens an arrival layer first.
- `Dashboard2026` starts with no selected company and a `live` state filter.
- `LineageFlow` already fits and highlights a selected path.

The continuity feature therefore does not replace a default company. It decides whether modern
mode opens the generic arrival or bypasses it for the explorer with one initial company.

## Decision record

### D1. Emit company context from the terminal engine

**Problem:** the browser adapter can parse the submitted command, but doing so would duplicate
company resolution outside the isomorphic engine. SSH, telnet and web could then disagree.

**Options:**

1. Parse `SubmitResult.ran` in `Terminal1998`.
   - Small UI-only change.
   - Duplicates parser and archive resolution logic.
2. Store `lastCompanyKey` inside `TerminalSession`.
   - Session naturally sees every command.
   - Makes state transfer adapter-specific and harder to test as a pure command result.
3. **Add a `company-context` engine effect.**
   - Resolution stays beside `WHOIS`, `LINEAGE` and `SOURCE`.
   - Browser consumes it; BBS adapters safely ignore it.
   - Terminal text remains byte-for-byte unchanged.

**Decision:** option 3.

```ts
type Effect =
  | { type: 'company-context'; companyKey: string }
  | ExistingEffects;
```

### D2. Keep the context in `App` memory only

**Problem:** top-bar mode changes happen outside `TerminalSession`, so the context must be
available above both panes.

**Options:**

1. URL query parameter: shareable but changes navigation semantics and survives reload.
2. `sessionStorage`: survives remounts but creates hidden persistence and cleanup rules.
3. **React state in `App`:** lasts for the page session, resets on reload, and is already where
   mode transitions are coordinated.

**Decision:** option 3. `App` stores `lastCompanyKey: string | null`.

### D3. A source changes context only when it names one company unambiguously

A source may support one company, several companies, or no company. The engine derives the set
from `repo.allEvents()`:

1. Resolve the canonical source with `repo.source(docId)`.
2. Find events whose `sources[].doc_id` equals the canonical source id.
3. Resolve each `company_ids[]` entry with `repo.findCompany(id)`.
4. Deduplicate stable company keys.
5. Emit context only when the set size is exactly one.

Examples in the public archive:

- `sed-10097618` → `daewoo-motor` (one company; sets context).
- `sed-12500036` → four companies (ambiguous; preserves prior context).

`READ` is not included because spec 04 names company lookup and source lookup, not every event
viewer action. It can be added later without changing this contract.

### D4. A carried company bypasses the generic arrival layer

**Problem:** opening the arrival layer and requiring another click would still break the trail.

**Decision:** `Modern2026` receives `initialCompanyKey`. When present, its initial layer is
`explore`, its initial tab is `evidence`, and `Dashboard2026` receives the same key. Without a
key, current arrival behavior remains unchanged.

Signal-view transitions continue to open the generic arrival because carrying signal context is
out of scope. `App` therefore keeps separate functions for generic modern entry and terminal/top-
bar context entry.

### D5. Select a deterministic graph node with a pure function

One company can have several nodes over time. The handoff should land on its latest visible state.

```ts
function focusNodeForCompany(graph: Graph, companyKey: string): string | null;
```

Selection order:

1. Nodes whose `companyKey` equals the requested key.
2. Prefer an `outcome` node.
3. Otherwise choose the node with the greatest `year`.
4. Break a tie by node id for deterministic tests.
5. Return `null` when no node exists.

The helper lives in `lib/graph/focus.ts`; it has no React or DOM dependency.

### D6. Initial filters are derived once, then the user owns the screen

When `initialCompanyKey` resolves:

- Korean company → `country = KR`.
- U.S. company → `country = US`, `cohort = all`.
- `stateFilter = null` so the line is not hidden.
- `selected = focusNodeForCompany(...)` after the graph is built.

An applied-key ref prevents graph rebuilds from resetting later user selections. Existing
`LineageFlow` behavior then highlights and fits the selected path. On narrow screens,
`EventStrip` receives the same inspection data.

## Components and interfaces

```ts
// lib/terminal/engine.ts
export type Effect =
  | { type: 'company-context'; companyKey: string }
  | ExistingEffect;

// components/Terminal1998.tsx
interface Props {
  onCompanyContext: (companyKey: string) => void;
  onModern: (snapshot?: GridSnapshot) => void;
}

// components/App.tsx
const [lastCompanyKey, setLastCompanyKey] = useState<string | null>(null);

// components/Modern2026.tsx
interface Props {
  initialCompanyKey?: string | null;
}

// components/Dashboard2026.tsx
interface Props {
  initialCompanyKey?: string | null;
}

// lib/graph/focus.ts
export function focusNodeForCompany(graph: Graph, companyKey: string): string | null;
```

## Data flow

### Successful terminal lookup

1. `runCommand('LINEAGE Daewoo Motor')` resolves one `Company`.
2. Output lines and menus are built exactly as today.
3. Engine appends `{ type: 'company-context', companyKey: 'daewoo-motor' }`.
4. `Terminal1998.finish()` calls `App.setLastCompanyKey`.
5. No visible terminal text changes.

### `TO 2026`

1. Terminal emits the existing `mode` effect.
2. `App.toModern(snapshot)` reads `lastCompanyKey` and shows modern mode.
3. `Modern2026` starts in `explore` when the key exists.
4. `Dashboard2026` derives country/filter defaults and selects the focus node.
5. `LineageFlow` fits and highlights the path while the existing morph overlay runs.

### Top-bar toggle

The top bar calls the same context-aware modern-entry function as `TO 2026`. If there is no
context, it shows the existing arrival layer.

### Ambiguous source

`SOURCE sed-12500036` renders the same source panel but emits no company effect. The previous
`lastCompanyKey` stays unchanged.

## Error handling

- Unknown or ambiguous company: no effect, existing output unchanged.
- Source with zero or multiple companies: no effect.
- Company key missing from archive: `Modern2026` opens the explorer without selection only when
  explicitly passed an unresolved key; no exception is shown.
- Company missing from graph: filters use the archive company when available, selection remains
  `null`, and the explorer stays usable.
- BBS adapters ignore `company-context`; SSH/telnet output and behavior remain unchanged.

## Correctness properties

### Property C1: lookup context is unambiguous

For any successful `WHOIS` or `LINEAGE` resolution, the effect key equals the resolved company's
stable archive key. Unknown and ambiguous lookups emit no company context.

### Property C2: source context never guesses

For any source, a context effect is emitted if and only if the source's cited events resolve to
exactly one stable company key.

### Property C3: graph focus is deterministic

For any graph and company key, `focusNodeForCompany` returns the same node regardless of input
node order. It prefers the outcome node, otherwise the latest year and then lexicographic id.

## Testing strategy

- `tests/terminal/continuity.test.ts`
  - successful Korean `WHOIS` and `LINEAGE`
  - successful U.S. lookup
  - unknown/ambiguous lookup
  - unique-company source
  - multi-company source
  - output text matches the pre-feature snapshots/expected command output
- `tests/graph/focus.test.ts`
  - outcome preferred
  - latest year fallback
  - order independence
  - missing company returns null
- Existing terminal snapshot, BBS transport and graph tests run unchanged.
- Targeted check: `npm run typecheck && npm test -- tests/terminal/continuity.test.ts tests/graph/focus.test.ts`.
- Final check: `npm run verify`.
- Manual desktop and narrow-screen path:
  1. `LINEAGE Daewoo Motor`
  2. `TO 2026`
  3. confirm explorer opens with Daewoo Motor path and evidence
  4. return to terminal, look up a U.S. company, use top-bar 2026 toggle
  5. confirm U.S. filter and company selection
