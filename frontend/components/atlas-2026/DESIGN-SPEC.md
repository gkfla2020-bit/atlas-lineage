# ATLAS Lineage · 2026 NOW — design spec (v1, 2026-11-30)

One 3D world in three layers. **Above ground:** Korea's 102 ATLAS groups as a city. **Below ground:** glass strata by year, with 18 lineage lines rising from the Daewoo Group of 1998. **Across the sea:** 10 U.S. companies, labelled by their deciding filed event.

Two rules hold everywhere:
- **Invent nothing.** Every company, state and date comes from the brief. Event titles are marked *Placeholder*. Korean names are draft translations to verify.
- **Layout encodes nothing.** Heights, sizes and positions never encode revenue, rank or value. The footer says so on screen.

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
| tower dim | `#141c2b` | the 92 unnamed groups | — |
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
| 102 towers | one `InstancedMesh`, 12×9 grid minus 6 plazas | Standard `#141c2b`, roughness .5, metalness .4. A shader patch adds cyan floors, edges and roof when lit (`aLit`), ×1.9 when selected, ×0.5 for the other lit towers while something is selected (`aSel`). |
| Plate | 44×32 slab, grid map | dark glass `#0a1222` @ .82, drawn after the lines so underground lines read as beneath it |
| Strata | 4 transparent boxes | opacity .10 (1998 band .16, amber tint), edges `#5b7db3` .38 → .75 for the band the scrubber is in |
| Chamber | octagonal prism r 4.2, h 4 | amber glass, emissive core ×1.15, soft additive light shaft, 5s breath |
| Lines | `Line2` (fat lines) | 2.4px (mobile 2.8), +2.4px selected, opacity .2 when another item is selected. Amber until 2000, then the state colour. Gap lines are dashed and fade to night over their last 2.4 years. |
| End marks | meshes | ring at the tower base, beacon beside the city, open ring (last known), end bar (ended), none for a gap |
| Selection | additive cone | beam over a tower / beacon / pillar. Ended, last-known and gap lines get a flat halo at their last record instead, so nothing is drawn above the record. |
| U.S. pier | 7×23 slab at sea level | 10 slim pillars `#7d786c` with glowing paper caps |

## 5. Light and post

- Hemisphere `#33476e` / night @ .5 · moon `#b9ccff` @ .85 · RoomEnvironment @ .14.
- Amber point light in the chamber (26 cd, 22u). Paper point light over the U.S. pier.
- `FogExp2(night, .0052)`, gradient sky dome, sea `#060b16` with a faint grid.
- Half-float target → UnrealBloom (strength .9, radius .6, threshold .62) → ACES output → FXAA. No MSAA: MSAA with half-float fails on some drivers.
- Labels are sprites in a second scene drawn after bloom: crisp, constant pixel size, never tone-mapped.

## 6. Camera

FOV 40°, damping .07, distance 9–340, polar angle ≤ 0.64π. Each preset is a direction, a look-at point and the points that must fit in a safe box (NDC). Distance and a small lateral shift are solved per viewport, so presets frame the same at 1440×900, 1920×1080 and 390×844.

| Preset | Direction (to camera) | Look-at | Must fit · safe box |
|---|---|---|---|
| World | (−.60, .34, .72) | (16, −16, 10) | block + U.S. pier · x ±.86, y −.62….50 |
| Groups today | (−.54, .56, .63) | (0, 0, 1) | plate + towers · x −.6….8, y −.6….62 |
| Underground | (−.62, .10, .78) | (0, −17, 0) | strata 1998 → surface · x −.72….8 |
| U.S. | (−.52, .42, .74) | pier centre | pier · x −.85….2 (room for tags on the right) |

Reset = World + year 2026 + no selection. Choosing an item from the index or search flies to it (groups / underground / U.S. direction, at 52 / 58 / 30u).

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

- **Height below ground is time.** Bands: 1998 (7u) · 1999 (5u) · 2000 (6u) · 2001 to Nov 2026 (16u). The surface is today.
- Lines leave the chamber in one bundle, stay bundled through the 1999 workout, fan out during the 2000 breakup, then rise straight up.
- **Still here (12):** reaches the surface at its group's tower. The two with no ATLAS group reach a beacon on the plate's front margin, beside the city. A tower lights when the scrubber passes the path's as-of month (the brief gives as-of dates, not arrival years).
- **Last known (2):** stops at the last-record date, open ring.
- **Ended (2):** stops at the year, end bar.
- **Record gap (2):** dashed grey, fades out at the last record. No line, beam or mark beyond it.
- The six lines that never reach the surface sit under empty plazas, so no unnamed tower is implied.
- Dates: `YYYY-MM` → mid-month, `YYYY` → mid-year.
- **U.S. pier:** 10 equal pillars ordered by filed-event date (ordinal; near = earlier). The five bare dates in the brief are read as "2026 state", the event given for Apple.

## 9. Label rules

- Full names only, never truncated. HTML wraps; 3D tags widen.
- **World:** city line, chamber, strata bands, U.S. title.
- **Groups today:** group names within 98u of the camera (dimmer before their tower lights).
- **Underground** (camera below +10u, within 96u): end-mark tags with state and date; year ticks 2005–2025.
- **U.S.** (within 44u): one tag per company — name · filed event · date.
- **Hover:** one bright tag with the full name and state, replacing that item's own tag. **Selection:** its tag is always shown.
- **Mobile:** chamber, short strata years, the short U.S. title and the selected item only.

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
