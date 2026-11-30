# Design: 02 Lineage Graph Engine

## Overview
```mermaid
flowchart LR
  J[data/groups/*.json] --> V[validate.ts\nschema + semantics]
  V -->|ok| G[graph.ts\nbuildLineageGraph]
  G --> S[snapshot.ts\nsnapshotAt(year)]
  S --> RF[components/modern\nReact Flow graph + cards]
  S --> AT[ascii-tree.ts\nTRACE output]
  G --> AR[lib/archivist]
  J --> MF[components/microfilm]
  VS[data/verification/sources.json] --> V
```

## Data model (`lib/types.ts`, `data/schema/lineage-group.schema.json`)
The directive's sample schema is kept field for field (`groupId`, `name`, `era`, `founder`,
`summary`, `affiliates[].successor`, `events[].sourceArticle`). Additions are marked ➕.

```ts
type Lang = 'en' | 'ko' | 'ja' | 'zh';
type Localized = { en: string; ko: string; ja?: string; zh?: string };
type PartialDate = string;                       // 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD'

interface SourceArticle {
  title: string;                                 // verbatim headline
  publishedAt: string;                           // YYYY-MM-DD, KST
  url: string;                                   // https; accepted source (journalism-grounding rule 1)
  excerpt?: string;                              // verbatim; Seoul Economic Daily and official records only (journalism-grounding rule 1); never for other outlets
  // ➕ publisher, source class and our summary for other outlets: see spec 04 design
  lang: 'en' | 'ko';                             // ➕
  kind: 'contemporary' | 'retrospective';        // ➕
}

interface LineageGroup {
  schemaVersion: 1;                              // ➕
  groupId: string;
  name: Localized;
  era: { founded: number | null; dissolved: number | null; peakRank: number | null };
  eraEvidence: Partial<Record<'founded'|'dissolved'|'peakRank', SourceArticle[]>>; // ➕
  founder: Localized | null;                     // null until an article says "founder"
  chairman: { name: Localized; evidence: SourceArticle[] } | null;                 // ➕
  summary: Localized;
  aliases: Partial<Record<Lang, string[]>>;      // ➕ search terms for the archivist
  affiliates: Affiliate[];
  events: TimelineEvent[];
  gaps: ArchiveGap[];                            // ➕
  meta: { lastVerified: string; editor: string };// ➕
}

interface Affiliate {
  id: string;
  name: Localized;
  aliases: Partial<Record<Lang, string[]>>;      // ➕
  parentId: string | null;                       // ➕ division of another affiliate
  status: 'acquired' | 'merged' | 'split' | 'renamed' | 'liquidated' | 'transferred' | 'unknown';
  membershipEvidence: SourceArticle[];           // ➕ may be empty only with a membership gap
  transitions: Transition[];                     // ➕ dated changes, chronological
  successor: Successor | null;                   // null only with a successor gap
}

interface Transition {                           // ➕
  id: string;
  date: PartialDate;
  type: 'creditor-support' | 'big-deal' | 'acquired' | 'merged' | 'renamed' | 'split' | 'liquidated';
  to: { kind: 'entity'; name: Localized; atlasGroupId: string | null }
    | { kind: 'affiliate'; affiliateId: string };
  eventId: string;                               // the event that carries the source
}

interface Successor {
  name: Localized;                               // today's company
  group: Localized | null;                       // ➕ today's business group
  atlasGroupId: string | null;
  atlasUrl: string | null;                       // https://en.sedaily.com/atlas/groups?g=<id>
  affiliateId?: string;                          // ➕ when the successor is another affiliate
  asOf: string;                                  // ➕ publication date of the newest evidence
  evidence: SourceArticle[];                     // ➕ at least one
}

interface TimelineEvent {
  id: string;
  date: PartialDate;
  dateNote?: string;                             // ➕ how the date was read from the source
  type: string;                                  // breakup, big-deal, court-ruling, acquisition, …
  title: Localized;
  summary: Localized;                            // ➕ our sentences; each backed by an excerpt (private copy for other outlets)
  policyContext: Localized | null;               // localized (directive had plain text)
  affiliateIds: string[];                        // ➕
  sourceArticle: SourceArticle;
  additionalSources: SourceArticle[];            // ➕
}

interface ArchiveGap {                           // ➕
  id: string;
  claimType: 'successor' | 'transition' | 'membership' | 'era' | 'founder' | 'contemporary-source' | 'event';
  affiliateId: string | null;
  subject: Localized;
  why: Localized;
  searchHints: string[];                         // archive search terms (not facts)
}
```

### Decision: partial dates
Sources say "in 2021" or "in April that year". Storing `2021-01-01` would invent precision.
Dates are strings of 4, 7 or 10 characters, compared by their earliest possible day
(`2021` → 2021-01-01), and displayed exactly as stored.

### Decision: contemporary sources first (corrected 2026-11-20)
The first draft assumed period clippings were unreachable because the www.sedaily.com search
page shows a human check. That premise was wrong: period articles open directly at
`www.sedaily.com/article/<id>` (found through ordinary web search, never by bypassing the
check). Each turning point therefore cites a Seoul Economic Daily staff article from the time
as its primary source where one exists; 2019 and 2026 retrospectives and Yonhap stories carried
by Seoul Economic Daily are secondary. Turning points still without a period article carry a
`contemporary-source` gap. Accepted sources and excerpt limits follow `journalism-grounding.md`
rule 1 (decided 2026-11-23); excerpts are always shown with publisher, reporter, input date
and link (see `data/notes/daewoo-source-ledger.md`).

### Decision: year range 1998–2026
The directive suggested 1998–2024. Verified turning points reach 2026 (the August 2026
standalone-forfeiture law), so the slider ends at the current year.

### Decision: no graph database
One group, about 10 affiliates and 15 events. A JSON file and an in-memory graph answer every
query in microseconds; a managed graph database would add cost and a second source of truth.

## Graph construction (`lib/lineage/graph.ts`)
Nodes: `group:<id>`, `affiliate:<id>`, `entity:<key>` (owners and successors).
Edges: `member` (group → affiliate), `division` (affiliate → parent), `transition`
(affiliate → entity or affiliate, with date), `successor` (affiliate → today's entity).
Entity keys normalize the English name (`hanwha-group`), so two transitions to the same owner
share one node.

## Snapshot (`lib/lineage/snapshot.ts`)
```ts
interface AffiliateState {
  affiliateId: string;
  year: number;
  owner: { kind: 'group' | 'entity' | 'unverified'; label: Localized; atlasGroupId: string | null };
  via: Transition | null;          // the transition that produced this state
  isCurrent: boolean;              // year >= successor.asOf year
}
function snapshotAt(group: LineageGroup, year: number): AffiliateState[];
```
Rule: the latest transition with `year(date) <= year` wins. A gap between two verified
transitions is reported as `unverified` when the affiliate has a `transition` gap covering
that period; otherwise the last verified owner holds.

## Validation (`lib/lineage/validate.ts`)
Returns `{ ok, issues: { code, path, message }[] }`. Codes include `TIME_INVERSION`,
`FUTURE_DATE`, `EVENT_AFTER_SOURCE`, `SELF_SUCCESSION`, `SUCCESSION_CYCLE`, `SOURCE_URL`,
`SOURCE_CLASS` (publisher not accepted or not yet confirmed), `SOURCE_DATE`, `EXCERPT_LENGTH`, `MISSING_GAP`, `UNKNOWN_REFERENCE`, `DUPLICATE_ID`,
`ATLAS_ID`, `I18N_MISSING`, `INCONSISTENT_SOURCE` (same URL, different title or date).

## Correctness properties

**Property 1 (directive PBT 1): no time inversion.**
*For any* generated group whose dates are consistent, the validator reports no
`TIME_INVERSION`; *for any* such group with one date moved earlier than its predecessor (or a
founding year moved past the dissolution year), the validator reports `TIME_INVERSION` at
that path. The shipped Daewoo file passes.
**Validates: Requirements 2.1–2.4**

**Property 2 (directive PBT 2): no circular succession.**
*For any* generated set of affiliates with random affiliate-to-affiliate successor links,
`findSuccessionCycles` returns exactly the cycles that a brute-force reachability check
finds, self-succession is always reported, and `traceLineage` terminates within
(number of affiliates + 1) steps. The shipped Daewoo file has no cycle.
**Validates: Requirements 3.1–3.3**

**Property 3 (directive PBT 3): every event is sourced.**
*For any* generated event, the validator accepts it if and only if `sourceArticle` is an
accepted source (journalism-grounding rule 1) with an https URL, `sourceArticle.publishedAt`
is a valid non-empty date, and, for a Seoul Economic Daily article or an official record, the
excerpt is non-empty and within its limit (≤ 200 characters in Korean or ≤ 30 words in
English). For another outlet's article the citation has no excerpt (an excerpt is an error)
and carries our sentence in English and Korean (amended 2026-11-23 08:55; the private copy of
the excerpt is read by `verify:sources` through a configured research path and only the
result is written). Changing only the URL's domain never changes
the verdict. Every event in the shipped Daewoo file passes and has a passing verification
record.
**Validates: Requirements 4.1–4.5**

**Property 7: snapshot monotonicity.**
*For any* valid group and any two years y1 < y2, an affiliate's owner at y2 is produced by a
transition that is the same as or later than the one at y1.
**Validates: Requirement 5.2**

## Error handling
- An invalid group file is excluded from the app with a visible console error in development;
  `npm test` and the hook fail with the issue list.
- Missing translations fall back to English with an `[en]` marker (UI) and an
  `I18N_MISSING` issue (validator).

## Testing strategy
- fast-check arbitraries in `tests/arbitraries.ts` generate groups, affiliates, transitions
  and events, with "corrupt one field" variants for negative properties.
- Example tests pin the Daewoo snapshot for 1998, 1999, 2016, 2021 and 2026.
- `npm run verify:sources` (network) writes `data/verification/sources.json`; `npm test`
  (offline) checks that every cited URL has a passing record.
