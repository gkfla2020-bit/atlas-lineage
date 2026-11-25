# Requirements: 02 Lineage Graph Engine

## Introduction
The engine turns one JSON file per business group into a time-aware succession graph: which
pre-breakup affiliate passed to which owner in which year, and what it is called today.
Both views (the modern graph and the terminal's ASCII tree) and the archivist read the same
engine output. Version 1 contains one group, Daewoo; the format is group-agnostic.

## Requirement 1: Group data files
**User story:** As the archive editor, I want one strict file per group, so that adding a
group never needs code changes and mistakes are caught when I save.

1.1 THE SYSTEM SHALL load every `data/groups/<groupId>.json` listed in `lib/data/registry.ts`
and SHALL fail the test run if a file exists that the registry does not list.
1.2 THE SYSTEM SHALL validate each file against `data/schema/lineage-group.schema.json`
(structure) and the semantic validator in `lib/lineage/validate.ts` (meaning).
1.3 WHEN a group file is saved in Kiro THE SYSTEM SHALL run `npm run validate:data` through
the `validate-lineage-json` hook and report every violation with its JSON path.
1.4 THE SYSTEM SHALL keep IDs unique within a file (affiliates, transitions, events, gaps).

## Requirement 2: No time inversion (directive PBT 1)
2.1 THE SYSTEM SHALL reject a group whose founding year is later than its dissolution year.
2.2 THE SYSTEM SHALL reject an affiliate whose transitions are not in chronological order,
or that has a transition after a terminal state (`liquidated`).
2.3 THE SYSTEM SHALL reject an event dated after the publication date of its own source
article, and any event or transition dated in the future.
2.4 THE SYSTEM SHALL compare partial dates (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`) by their
earliest possible day, so `2021` never sorts after `2021-03`.

## Requirement 3: No circular succession (directive PBT 2)
3.1 THE SYSTEM SHALL reject an affiliate that names itself as its own successor.
3.2 THE SYSTEM SHALL reject any chain of affiliate-to-affiliate successions that returns to
an affiliate already in the chain, and SHALL report the cycle path.
3.3 WHEN tracing a lineage THE SYSTEM SHALL terminate even on invalid (cyclic) data.

## Requirement 4: Every event has a source (directive PBT 3)
4.1 THE SYSTEM SHALL reject a timeline event whose `sourceArticle` is not an accepted source
(`journalism-grounding.md` rule 1, decided 2026-11-23: a Seoul Economic Daily article, an
article by an outlet a person confirmed as listed in BigKinds, or an official record of the
KFTC, DART, a court or the Official Gazette, or another official record a person accepted
under that rule: a disclosure, notice, judgment or resolution that KRX KIND or a government
agency publishes as required by law), whose URL is not `https`, or whose `publishedAt` is
empty or not a valid `YYYY-MM-DD` date. For articles, acceptance follows the outlet that
wrote the article, never the URL's domain.
4.2 THE SYSTEM SHALL reject an empty excerpt and an excerpt over its limit for a Seoul Economic
Daily article or an official record (over 200 characters in Korean or 30 words in English).
For another outlet's article (a wire story carried on sedaily.com counts as the wire
service's) THE SYSTEM SHALL treat an `excerpt` as an error, SHALL require our own sentence
(`wireSummary`, English and Korean) instead, and SHALL NOT require a non-empty excerpt
(decision of 2026-11-23 08:55). Characters are Unicode code points.
4.3 THE SYSTEM SHALL require every successor and every transition to resolve to at least one
source (directly or through its event).
4.4 IF an affiliate has no verified successor or no membership evidence THEN THE SYSTEM SHALL
require a matching entry in `gaps`.
4.5 THE SYSTEM SHALL fail the test run when a cited URL has no passing record in
`data/verification/sources.json`. `verify:sources` SHALL check another outlet's citation
against the private excerpt copy through a configured research path, and SHALL write only
the result to `data/verification/`, never the excerpt text.

## Requirement 5: Year snapshot (F2)
**User story:** As an analyst, I want to drag a year slider, so that I see who owned each
former Daewoo company in that year.

5.1 THE SYSTEM SHALL offer a year range from 1998 to the current year (2026), defaulting to
the current year.
5.2 WHEN the year changes THE SYSTEM SHALL compute, for each affiliate, the latest transition
dated on or before that year and show its owner; before the first transition the owner is
the original group.
5.3 WHERE a gap exists between transitions THE SYSTEM SHALL label the state "owner not
verified" instead of carrying the previous owner forward silently.
5.4 THE SYSTEM SHALL render the same snapshot as an ASCII tree for the terminal (`TRACE`).
5.5 WHEN the user presses Play THE SYSTEM SHALL step through the years at one year per
second with a visible Pause control, and SHALL not auto-play WHILE reduced motion is set.

## Requirement 6: Microfilm viewer (F3)
6.1 WHEN the user opens a timeline event THE SYSTEM SHALL show the date, our localized title
and summary, the policy or legislative context, the verbatim excerpt (Seoul Economic Daily
and official records only), the source's publisher, title and publication date, and a link
to the original. For another outlet's article every view SHALL show our own sentence in
place of an excerpt, with no empty excerpt box or empty quotation.
6.2 WHEN the source is retrospective THE SYSTEM SHALL say so and state that the
contemporary clipping is an archive gap.
6.3 THE SYSTEM SHALL close the viewer on Esc and return focus to the element that opened it.

## Requirement 7: ATLAS links (F6)
7.1 WHERE a successor belongs to a group covered by ATLAS THE SYSTEM SHALL show
"View on Sedaily ATLAS →" linking to `https://en.sedaily.com/atlas/groups?g=<atlasGroupId>`.
7.2 THE SYSTEM SHALL only use `atlasGroupId` values present in the ATLAS group registry
snapshot (`data/verification/atlas-groups.json`, 102 IDs read on 2026-11-20).
7.3 THE SYSTEM SHALL include ATLAS links in the source verification run and report non-200
responses.

## Requirement 8: Gaps are first-class
8.1 THE SYSTEM SHALL list unverified items in an "Archive gaps" panel and through `GAPS`,
each with what is missing, why it matters and search hints.
8.2 THE SYSTEM SHALL NOT render a gap as a node, edge, timeline event or archivist sentence.

## Requirement 9: Localized data
9.1 THE SYSTEM SHALL require English and Korean for every localized data field, and Japanese
and Chinese once those locales are enabled in `lib/i18n/config.ts`.
9.2 WHEN a group file or message catalogue is saved THE SYSTEM SHALL run the
`check-i18n-parity` hook and list missing keys per locale.

## Step 2 addendum (2026-11-23): 2026 intelligence dashboard

These requirements replace the light mockup view (`components/ModernAtlas.tsx`, no longer mounted).

### Requirement G1: Graph model
1. THE graph SHALL be built deterministically from the data (`lib/graph/build.ts`): one lane per
   company, x = year (1998 → 2026), one edge per recorded event carrying its type, layer
   (entity / business) and evidence document IDs.
2. Entity events SHALL advance the company's own line; business events SHALL branch to the company
   or buyer that took the business.
3. THE graph SHALL contain no cycles, and every edge SHALL carry evidence or be marked unverified.
4. Private research events SHALL NOT be drawn in the graph; they appear only in the local inspector.

### Requirement G2: Dashboard
1. Totals (companies, events, unverified, sources opened, gaps, reviewed 0) SHALL be computed from
   the data at runtime.
2. THE graph SHALL support zoom, pan, a minimap and controls. WHEN a node is selected THE path
   (ancestors and descendants) SHALL light up and the view SHALL zoom to it; other elements turn
   grey without lowering text contrast.
3. THE inspector SHALL show the same summary as the terminal WHOIS, the events with [entity] /
   [business] tags, and source cards (title, publisher, date, URL, retrieval date, excerpt, excerpt
   hash, page hash, status).
4. Filters: Korea / US / both, and US thrived / failed. A year slider SHALL filter events by year.
5. Below 720 px THE dashboard SHALL show the company list and inspector instead of the graph.

### Requirement G3: Morph
1. `TO 2026` SHALL turn the visible terminal glyphs into points that travel to the graph nodes and
   reveal the dashboard, and the dashboard SHALL be usable within 4 seconds of the command.
2. Any key or click SHALL skip the transition; reduced-motion users SHALL get a 0.3 s fade.
