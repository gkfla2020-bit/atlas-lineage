# Requirements: 08 2026 3D World

> **Status 2026-12-04: written after the build.** The 3D world (2026 NOW, VER 5) was ported from a
> Claude Design hand-off on 2026-11-30 and changed through 2026-12-02 (PRs #130, #132, #133, #142,
> #146, #149, #154 and the Watch, first-visit and U.S. island work). This spec records the
> requirements that code and tests meet now, so the next change starts from a written contract
> instead of the commit log. Each criterion names its proof in `tasks.md`.

## Introduction

2026 NOW answers one question in three dimensions: where did the 18 traced pieces of the 1998
Daewoo Group go? Above ground, the 102 groups of today's ATLAS form a city; the groups that hold a
former Daewoo piece stand as tall lit towers. Below ground, 18 lineage lines hang from the 1998
Daewoo Group like roots, read against a year ruler. Across the water, 10 U.S. case studies stand as
buildings made of their own SEC filings.

The rules of the archive apply unchanged (`journalism-grounding.md`, `design-copy-rules.md`,
`retro-ux-accessibility.md`): no fact without a cited source, no inferred successor, layout carries
no revenue, rank or value.

Design source: `frontend/components/atlas-2026/DESIGN-SPEC.md` (v2, 2026-12-01), and
`docs/design/us-island/v1/plan.html` for the U.S. island.

Current architecture, for reference:
- `lib/world3d/data.ts`: groups, paths, events, sources, U.S. cases and totals, all derived from
  `lib/botanical/model.ts`, `lib/botanical/world.ts`, `PublicRepo` and the U.S. corpus.
- `lib/world3d/watch.ts`, `lib/world3d/us-buildings.ts`, `lib/world3d/first-visit.ts`: the story
  chapters, the U.S. building plans and the first-visit trace.
- `frontend/components/atlas-2026/engine/AtlasWorld.js`: plain three.js engine (`three@0.170.0`).
- `frontend/components/atlas-2026/react/Atlas2026.jsx`: panels, index, search, record log, Watch.
- `frontend/components/atlas-2026/World3DHost.tsx`: the host in `Modern2026.tsx`.

Out of scope: the 1998 terminal, the graph explorer (`?v=old`), the archive data, VER 1–4.

## Requirements

### Requirement 1: Everything in the world comes from the archive
**User story:** As a reader, I want every tower, line, event and number to be the archive's own,
so that the 3D world cannot disagree with the terminal or the explorer.

#### Acceptance criteria
1. THE world SHALL take its 18 paths, their states, the 87 events and the source documents from the same model as the other 2026 versions. Nothing SHALL be typed into the engine by hand.
2. THE world SHALL name a group only when a recorded successor sits in it, with one lit tower per such path.
3. THE totals line SHALL say its scope ("Korea: 18 paths · 87 events · 83 source documents").
4. Slots for pieces without an ATLAS group (plazas, the front edge of the plate) SHALL be assigned in archive order, so that a new path needs no engine edit.
5. Heights SHALL mark one thing only: whether the archive has a record for the group. The footnote SHALL say so on screen.

### Requirement 2: A building opens its record
**User story:** As a reader, I want to open any building or line and read what the archive holds
for it, with the way to the source.

#### Acceptance criteria
1. WHEN a path is opened (building, line, index or search), THE panel SHALL show its 1998 name, its 2026 name or state, and its events.
2. THE panel SHALL print a record log: `ATLAS> TRACE <company>`, then each event and the documents it cites (archive id, publisher, date; no headline), then `END OF RECORD` with the counts.
3. THE log SHALL stream about 40 ms a line, keep the newest line in view while it streams, and return to its first line when complete. With reduced motion it SHALL print at once.
4. EVERY Korean event in a panel SHALL open its public event in the microfilm reader. EVERY U.S. event SHALL link to its SEC filing.
5. "Read it in the 1998 terminal" SHALL run a command the terminal answers (`ARTICLES <1998 name>`). "Graph and all sources" SHALL open the explorer on the same company.
6. WHEN a building with no former Daewoo piece is clicked or tapped, THE world SHALL show a tag saying so, instead of doing nothing.

### Requirement 3: Tags stay readable
**User story:** As a reader, I want names that do not sit on top of each other.

#### Acceptance criteria
1. WHEN two tags would overlap on screen, THE engine SHALL hide the less important one until the view frees its spot. Order: selection, then priority, then tags already showing, then nearer first.
2. THE hovered or selected item SHALL always show its tag.
3. IN the U.S. view, all 10 company tags SHALL show at 1440×900.

### Requirement 4: The U.S. island is made of filings
**User story:** As a reader, I want the U.S. comparison to show the filed record, not a verdict.

#### Acceptance criteria
1. EACH U.S. company SHALL be a building of one floor per filed event, in date order; a crown only for a latest filing.
2. Lights SHALL go off from a Chapter 11 filing until an emergence, and a liquidation SHALL leave an outline only. No building SHALL be drawn as alive or dead beyond what a filing states.
3. THE island SHALL split companies by whether they still file, keep every building apart and on the island, and keep date order from far to near.
4. A floor SHALL be built when the year readout reaches its year.

### Requirement 5: Watch the story
**User story:** As a first-time visitor, I want the world to tell the story by itself.

#### Acceptance criteria
1. Watch SHALL use the same eleven chapters as the time city, in the same order; each chapter SHALL name its focus, and none SHALL fall back silently.
2. A company focus SHALL be a path whose own record holds the event; the 1998 chamber SHALL be used only for group-wide events.
3. Time SHALL only run forward through the chapters, and the slider, the year readout and the engine year SHALL agree while it plays.
4. AFTER a redial from the terminal, THE story SHALL continue after the terminal's line drop when the visitor saw it, and start at 1998 otherwise.
5. THE answer card SHALL count every piece once, by its own recorded state.

### Requirement 6: Speed and fallback
**User story:** As a visitor on any machine, I want 2026 to open without a dead screen.

#### Acceptance criteria
1. three.js SHALL load only for 2026 (not on the first page load), and SHALL be fetched in idle time while the terminal is read.
2. THE title, search and buttons SHALL paint before the scene is built.
3. Leaving 2026 SHALL show the terminal before the 3D scene is torn down.
4. WHEN WebGL is unavailable, THE page SHALL show VER 4 instead.
5. Visitors SHALL see VER 5 only; the version switch SHALL show with `?ver=` in the address.

### Requirement 7: Accessibility, language and phones
**User story:** As a reader using a keyboard, a screen reader, Korean, or a phone, I want the
same world.

#### Acceptance criteria
1. THE index (keyboard list) and search SHALL reach every path and every U.S. company.
2. THE world SHALL switch English and Korean without reload, and tags SHALL repaint in the new language.
3. AT 390×844, THE canvas SHALL fill the space below the top bar, the panel SHALL be a bottom sheet, the camera buttons SHALL wrap so none leaves the screen, and the page SHALL not scroll sideways.
4. axe SHALL report no violations on the 3D view at 1440×900 and 390×844, in both languages.
