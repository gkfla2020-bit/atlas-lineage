# Tasks: 08 2026 3D World

> **Status 2026-12-04: written after the build, reconciled with the code.** Each line names its
> proof. `[x]` = an automated test proves it; `[~]` = built and checked in a browser (headless
> Chrome, production build), no automated test yet; `[-]` = not built on purpose, reason on the line;
> `[ ]` = open.

## 1. Data from the archive (requirement 1)
- [x] 1.1 `lib/world3d/data.ts`: groups, paths, events, sources, U.S. cases and totals derived from `lib/botanical/{model,world}.ts`, `PublicRepo` and the U.S. corpus. Test: `tests/world3d/data.test.ts` ("has the same paths, states and totals as the 2026 model"). PR #130
- [x] 1.2 A group is named only when a recorded successor sits in it, one lit tower per path. Test: `data.test.ts` ("names a group only when a recorded successor sits in it"). PR #130
- [x] 1.3 Plaza and beside-city slots assigned in archive order (`PLAZA_SLOTS`, `BESIDE_CITY` in `AtlasWorld.js`). Proof: no path id appears in the engine; `data.test.ts` covers every path. PR #130, #142
- [x] 1.4 One count of a company's record, `publicRecord()` in `lib/archive/summary.ts`, used by the terminal, the explorer and the 3D world. Test: `tests/terminal/navigation.snap.test.ts`, `tests/terminal/us.snap.test.ts` (summary lines). PR #154
- [~] 1.5 Totals line says its scope ("Korea: …"); footnote says heights mark only "has a record". Files: `frontend/components/atlas-2026/data/lineage.ts`. Checked in a browser. PR #142, #154

## 2. Panel and record log (requirement 2)
- [x] 2.1 Every Korean panel event opens a public event in the microfilm reader. Test: `data.test.ts` ("every event in a panel opens a public event"). PR #130
- [x] 2.2 U.S. events link to their SEC filings. Test: `data.test.ts` ("U.S. companies carry their deciding filed event and filing links"). PR #130
- [x] 2.3 "Read it in the 1998 terminal" runs a command the terminal answers. Test: `data.test.ts` ("runs a command the terminal answers"). PR #130
- [x] 2.4 Record log sources are archive id, publisher and date, no headline. Test: `data.test.ts` ("the record log prints the sources of each event"). PR #133
- [~] 2.5 Record log streams at 40 ms a line, follows the newest line, returns to the top when done; reduced motion prints at once. Files: `Atlas2026.jsx` (`RecordLog`). Checked: Hanwha Ocean streams 8 events and 13 source lines (PR #133); returns to top (PR #154)
- [~] 2.6 A building with no former Daewoo piece shows a tag on click or tap. Files: `AtlasWorld.js` (`tower:<index>`). Checked by mouse and touch events in a browser. PR #133

## 3. Tags (requirement 3)
- [~] 3.1 Overlap pass: rank by selection, priority, already showing, nearness; hide a tag that hits a placed one. Files: `AtlasWorld.js` (`updateLabels`). Checked: Groups view shows no overlapping tags at 1440×900 (PR #130)
- [~] 3.2 All 10 U.S. tags show in the U.S. view at 1440×900 (slim tags, higher camera). Checked in a browser. PR #142
- [ ] 3.3 An automated check for 3.1–3.2 (project the tags at fixed camera presets and assert no rectangles overlap)

## 4. U.S. island (requirement 4)
- [x] 4.1 One floor per filed event, in date order; crown only for a latest filing. Test: `tests/world3d/us-buildings.test.ts`. Files: `lib/world3d/us-buildings.ts`
- [x] 4.2 Lights off from Chapter 11 until emergence; outline only after liquidation. Test: `us-buildings.test.ts`
- [x] 4.3 Island split by "still files", buildings apart and on the island, date order far to near. Test: `us-buildings.test.ts`
- [x] 4.4 A floor is built when the year readout reaches its year. Test: `us-buildings.test.ts`
- [-] 4.5 Collapse a tower at a bankruptcy year. Not built: the comparison is labelled by the filed event, never alive or dead, and the archive has open gaps for Enron and Blockbuster (no filing confirms the end of the entity). See the decision record in `design.md`

## 5. Watch (requirement 5)
- [x] 5.1 Eleven chapters in time-city order, each with its focus written down. Test: `tests/world3d/watch.test.ts`. Files: `lib/world3d/watch.ts`
- [x] 5.2 Company focus holds the event; chamber only for group events. Test: `watch.test.ts`
- [x] 5.3 Time only runs forward. Test: `watch.test.ts`
- [x] 5.4 After a redial, continue after the line drop when it was seen. Test: `watch.test.ts`
- [x] 5.5 The answer counts each piece once by its state. Test: `watch.test.ts`
- [~] 5.6 Slider, year readout and engine year agree during Play. Checked: 56 samples over 14 s, 0 mismatches (PR #154)

## 6. Speed and fallback (requirement 6)
- [~] 6.1 three.js only in the 2026 chunk, fetched in idle time. Files: `World3DHost.tsx` (`preloadWorld3D`), `App.tsx`. Checked: first-load JS 425 KB, 582 KB after opening 2026 (PR #130); idle prefetch (PR #154)
- [~] 6.2 Shell paints before the scene is built; teardown 700 ms after the terminal shows. Files: `Atlas2026.jsx`. Checked without a graphics card: 2026→1998 terminal visible at 0.39 s (was 2.75 s). PR #154
- [ ] 6.3 First 2026 click without a graphics card still blocks about 4 s (shader compile). Candidate: render in a Worker with `OffscreenCanvas`. Open; owner to be decided
- [~] 6.4 No WebGL → VER 4 (`onNoWebgl` in `Atlas2026.jsx`, `Modern2026.tsx`). Checked by running without WebGL. PR #130
- [~] 6.5 Visitors see VER 5 only; `?ver=` shows the switch. Files: `Modern2026.tsx`. Checked at 1440×900 and 390×844. PR #146

## 7. Accessibility, language, phones (requirement 7)
- [x] 7.1 Index and search reach every path and U.S. company. Test: `data.test.ts` ("search and the keyboard index reach every path and U.S. company")
- [~] 7.2 EN/KO switch without reload; tags repaint. Checked in a browser (Hanwha Ocean panel and terminal link in Korean). PR #130
- [~] 7.3 Phone 390×844: canvas below the top bar, bottom sheet, camera buttons wrap, no sideways scroll. Checked. PRs #132, #154
- [~] 7.4 axe: 0 violations on the 3D view at 1440×900 and 390×844, EN and KO. Checked with axe-core. PRs #130, #142
