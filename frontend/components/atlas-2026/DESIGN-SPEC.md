# ATLAS Lineage · 2026 NOW — design spec (v2, 2026-12-01)

One 3D world in three layers. **Above ground:** Korea's 102 ATLAS groups as a city — the hero of the frame. **Below ground:** 18 lineage lines hang like roots down to the Daewoo Group of 1998, read against a slim year ruler (no glass box). **Across the sea:** 10 U.S. companies as buildings made of their own filed events (one floor per event), labelled by their deciding filed event.

v2 changes: the 92 unnamed towers are low blocks and the 10 named towers share one height; the glass strata box is gone (ruler + rising scan outline instead), the city is about twice as large (2.5u footprint, 6–13u tall), the World camera frames the city, and the U.S. pillars became windowed buildings on an island behind-right of the city.

Two rules hold everywhere:
- **Invent nothing.** Every company, state and date comes from the brief. Event titles are marked *Placeholder*. Korean names are draft translations to verify.
- **Layout encodes nothing but the record.** Height marks one thing only: whether this archive has a record for the group (10 named towers, all the same height; 92 low blocks). On the U.S. island, height is the number of filed events in this archive (one floor each). Heights, sizes and positions never encode revenue, rank or value, and the footer says so on screen.

---

## 1. Color

Contrast is measured on night `#05080f` (and on the panel `#0a1020`).

| Token | Hex | Role | Contrast |
|---|---|---|---|
| night | `#05080f` | ground, sky top, fog | — |
| ink / ink-2 / ink-3 | `#e8eef7` / `#a9b5c8` / `#8592a8` | text levels | 17.2 / 9.7 / 6.4 |
| cyan → blue | `#3ee8ff` → `#4d7cff` | **Still here** (blue at the 2000 fan, cyan from ~2008 up) | 13.5 / 5.4 |
| amber | `#ffb000` | 1998 heritage: chamber, line stems before 2000, kicker | 10.9 |
| lavender | `#b7a6ff` | **Last known** | 9.5 |
| red (muted) | `#e0766b` | **Ended** | 6.7 |
| grey | `#8a94a6` | **Record gap** (dashed, fades) | 6.6 |
| paper | `#efe6d2` | U.S. pillars and tags | 16.1 |
| tower dim | `#1b2537` | the 92 unnamed groups (faint blue-grey windows) | — |
| focus | `#ffd166` | 2px focus ring, 2px offset | — |

States never rely on hue alone. Each has its own end mark and line style: a ring at the tower, an open ring, an end bar, a dashed fade.

## 2. Type

Minimum 12px everywhere, including the 3D labels.

| Use | Family | Size / line | Notes |
|---|---|---|---|
| Headline "2026 NOW" | Newsreader 500 | 64 / 0.95, −2% | 36 on mobile |
| Panel title | Newsreader 500 | 32 / 1.08 | 26 on mobile |
| Dek | Inter 400 | 15 / 1.5 | ink-2 |
| UI, lists, panel body | Inter 400–500 | 13–14 / 1.35–1.45 | |
| Data, kickers, 3D labels | JetBrains Mono 400–600 | 12–14 | kickers +0.12–0.14em |
| Year readout | JetBrains Mono 500 | 28 | tabular figures |

Korean: Noto Serif KR / Noto Sans KR sit second in every stack, mono included. All containers wrap; nothing depends on English string length.

## 3. Spacing and shape

- Scale 4 · 8 · 12 · 16 · 24 · 32. Screen gutter 24 (mobile 16).
- Radii 6 (rows) · 10 (fields, buttons) · 14 (timeline, legend) · 16 (panel, index) · 999 (chips).
- Glass surfaces: `rgba(9,14,26,.78)`, 14–22px backdrop blur, 1px `rgba(150,175,215,.28)` border.
- Side panel 380px + 24px gutter. When it opens, the 3D view shifts its projection centre 404px left (view offset, same scale), so the selection is never behind the panel.
- Touch targets ≥ 44px (chips 36 on desktop, 40 on mobile).

## 4. Materials

| Object | Build | Material |
|---|---|---|
| 102 towers | one `InstancedMesh`, 12×9 grid minus 6 plazas. Named 10: 2.5u footprint, all 11u tall. Unnamed 92: 1.8u, 1.3–2.6u (hash of the slot) | Standard `#1b2537`, roughness .5, metalness .4. A shader patch draws faint blue-grey windows on unnamed towers and cyan floors, edges and roof when lit (`aLit`), ×1.9 when selected, ×0.5 for the other lit towers while something is selected (`aSel`). |
| Plate | 58×42×1.2 slab, grid map | dark glass `#0a1222` @ .74, drawn after the lines so the roots read as beneath it |
| Underground | no box | slim year ruler from the plate's front-left corner (`#5b7db3`), cyan footprint outline that rises with the playing year |
| Chamber | octagonal prism r 2.7, h 2.4 | amber glass, emissive core ×1.15, soft additive light shaft, 5s breath |
| Lines | `Line2` (fat lines) | 2.4px (mobile 2.8), +2.4px selected, opacity .2 when another item is selected. Amber until 2000, then the state colour. Gap lines are dashed and fade to night over their last 2.4 years. |
| End marks | meshes | ring at the tower base, beacon beside the city, open ring (last known), end bar (ended), none for a gap |
| Selection | additive cone | beam over a tower / beacon / pillar. Ended, last-known and gap lines get a flat halo at their last record instead, so nothing is drawn above the record. |
| U.S. island | slab sized to the layout (about 15×27u), behind-right of the city, with a cross street | 10 buildings, one floor per filed event (`lib/world3d/us-buildings.ts`, design `docs/design/us-island/v1`). Same tower shader: floors with paper windows (aLit .2, 0 while in Chapter 11), acquisition annexes in pale cyan, a latest-filing crown in amber, rename (amber) and Chapter 11 (red) bands, liquidation floors as a dashed grey outline only, the merger into Verizon as a bridge ending in a ring |

## 5. Light and post

- Hemisphere `#33476e` / night @ .5 · moon `#b9ccff` @ .85 · RoomEnvironment @ .14.
- Amber point light in the chamber (18 cd, 16u). Soft paper point light over the U.S. island.
- `FogExp2(night, .0052)`, gradient sky dome, sea `#060b16` with a faint grid.
- Half-float target → UnrealBloom (strength .9, radius .6, threshold .62) → ACES output → FXAA. No MSAA: MSAA with half-float fails on some drivers.
- Labels are sprites in a second scene drawn after bloom: crisp, constant pixel size, never tone-mapped.

## 6. Camera

FOV 40°, damping .07, distance 9–340, polar angle ≤ 0.64π. Each preset is a direction, a look-at point and the points that must fit in a safe box (NDC). Distance and a small lateral shift are solved per viewport, so presets frame the same at 1440×900, 1920×1080 and 390×844.

| Preset | Direction (to camera) | Look-at | Must fit · safe box |
|---|---|---|---|
| World | (−.45, .40, .80) | (4, 2, 0) | city plate + towers (island sits behind-right) · x ±.86, y −.64….68 |
| Groups today | (−.54, .56, .63) | (0, 0, 1) | plate + towers · x −.66….84, y −.66….7 |
| Underground | (−.62, .06, .78) | (0, −9, 0) | roots 1998 → surface · x −.72….82 |
| U.S. | (−.5, .72, .5) | island centre | buildings · x −.56….5 (back-row tags open right, front-row tags left) |

Reset = World + year 2026 + no selection. Choosing an item from the index or search flies to it (groups / underground / U.S. direction, at 66 / 52 / 40u).

## 7. Motion

| Move | Timing | Reduced motion |
|---|---|---|
| Camera preset | 760ms, ease in-out cubic | instant cut |
| Focus on item | 820ms, ease in-out cubic | instant cut |
| Panel in + view shift | 420ms, ease out cubic | instant |
| Year scrub | 450ms, ease out cubic | instant |
| Play 1998 → 2026 | 1.1 yr/s to 2001, 3.4 yr/s after, ≈10s | one year per 700ms step |
| Idle drift | 2.1°/s, stops at the first touch, wheel or preset | off |
| Label fade, chamber breath | 200ms, 5s cycle | none |

## 8. Encoding

- **Depth below the plate is time.** Ruler bands: 1998 (3u) · 1999 (2.5u) · 2000 (5u) · 2001 to Nov 2026 (9.5u). The plate is today.
- Lines leave the chamber in one bundle, stay bundled through the 1999 workout, fan out during the 2000 breakup, then rise straight up.
- **Still here (12):** reaches the surface at its group's tower. The two with no ATLAS group reach a beacon on the plate's front margin, beside the city. A tower lights when the scrubber passes the path's as-of month (the brief gives as-of dates, not arrival years).
- **Last known (2):** stops at the last-record date, open ring.
- **Ended (2):** stops at the year, end bar.
- **Record gap (2):** dashed grey, fades out at the last record. No line, beam or mark beyond it.
- The six lines that never reach the surface sit under empty plazas, so no unnamed tower is implied.
- Dates: `YYYY-MM` → mid-month, `YYYY` → mid-year.
- **U.S. island:** two blocks across a street: still filing in 2026 (a `current_state` filing: Apple, Microsoft, Amazon, Berkshire, Walmart, Kodak) at the near end, filings ended (Enron, WorldCom, Lehman, Blockbuster) at the far end. Inside each block, deciding-event date order from far to near, in two alternating rows.
- **U.S. floors:** the 1998 row is a wide first floor (a 1998 merger adds a wing). Then one floor per event in date order: acquisition = annex, rename = amber band, asset sale = the visible side cut back, split-off = the floor shifted, Chapter 11 = red band and lights off until an emergence, emergence = a narrower new floor with lights on, plan effective or liquidation = outline only, merged into = a bridge. A latest filing adds a crown.
- **U.S. time:** a floor is built while the year readout shows its event's year (0.15 yr grow, floors stack as they grow); the 1998 row stands from the start. Nothing collapses: the record's own dates switch lights off and leave outlines.

## 9. Label rules

- Full names only, never truncated. HTML wraps; 3D tags widen.
- **World / Groups today:** group names within 150u of the camera (dimmer before their tower lights), chamber, U.S. title. Ruler bands only from lower angles.
- **Underground** (camera below +8u, within 120u): end-mark tags with state and date; year ticks 2005–2025.
- **U.S.** (within 110u): one two-line tag per company — name, then filed event · date. Back row: at the roof, opening right. Front row: at the foot on the open side, opening left. Block titles sit at the island's ends (far-left: filings ended, near-right: still filing in 2026). Korean tags step aside.
- **Hover:** one bright tag with the full name and state, replacing that item's own tag. **Selection:** its tag is always shown.
- **Mobile:** chamber, short ruler years and the selected item only.

## 10. Accessibility, mobile, performance

- Canvas `role="img"` with a full description. A skip link opens the **Index**: the chamber, the 18 paths grouped by state and the 10 U.S. companies, all buttons, driving the same selection. A polite live region announces each selection.
- ≤ 720px: bottom sheet (≤ 62% height) instead of the panel; the header hides while it is open; presets scroll horizontally; legend hidden.
- Pixel ratio ≤ 1.5 desktop / 2 mobile. Renders on demand, pauses off-screen. `snapshot` mode renders one frame to an image and releases the GPU (used for the static screens on the design canvas).
- If WebGL is unavailable, the canvas shows a message and the Index still lists every path.

## 11. Screens (design canvas)

00 interactive prototype · 01 overview · 02 Hanwha Group → Hanwha Ocean · 03 underground, Daewoo Telecom (record gap) · 04 U.S. island, Enron · 05 year 2000 · 06a mobile overview · 06b mobile bottom sheet · 07 Korean toggle. PNG references from the standalone build are in `screens/` (rendered with a software GPU, so bloom is slightly softer than on hardware).

## 12. Data and placeholders

- Totals shown: 18 paths · 87 events · 83 sources · 102 ATLAS groups · 10 named.
- Event rows per path: 1998 row, two `YYYY-MM` rows and the state row, all marked *Placeholder* until wired to the archive. Each row has "Read the article" (U.S.: "Read the filing").
- Panel actions: "Graph and all sources →" and "Read it in the 1998 terminal ▸" call `onNavigate(href, ctx)`.
- Korean company and group names in `src/data/lineage.js` are drafts. Check them against the ATLAS Korean edition.
