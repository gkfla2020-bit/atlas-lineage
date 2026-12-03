# Tasks: 06 Terminal Object

Each task names the test that proves it. Tick a box only after that test passes, and add the file
names on the same line.

## 1. Grid and ANSI (requirement 3.2)
- [x] 1.1 `Grid`: scroll region (top, bottom); line feed and clear stay inside the region; cursor save and restore. Test: `tests/terminal/grid-region.test.ts` (7 tests). Files: `lib/terminal/grid.ts`
- [x] 1.2 `AnsiWriter`: `CSI r`, `CSI H`, `ESC 7` / `ESC 8`, `CSI J` inside the region. Test: `tests/terminal/ansi-region.test.ts` (5 tests). Files: `lib/terminal/ansi.ts`

## 2. Frame (requirements 1, 2)
- [x] 2.1 `lib/terminal/frame.ts`: `statusLine` and `keyBar`, exactly 80 display columns in ko and en, at both speeds; key cell column ranges. Test: `tests/terminal/frame.test.ts` (7 tests). Files: `lib/terminal/frame.ts`
- [x] 2.2 Session draws the frame on connect, at each prompt, on a speed change and after `CLS`; no timer. The pager prompt redraws it too. Test: `tests/terminal/session-frame.test.ts`. Files: `lib/terminal/session.ts` (`frame` option, `PAGE_LINES_FRAMED`)
- [x] 2.3 `PAGE_LINES = 21`; update the page counts that existing tests assert. Test: `session-frame.test.ts` (21-line page). The frame is opt-in on the session (`frame: true`), so the existing pager tests keep 23 lines and needed no change
- [x] 2.4 TUI suspends and restores the frame. Test: `tests/terminal/session-frame.test.ts` (TUI case)

## 3. Keys (requirement 4)
- [x] 3.1 `KeyDecoder`: F1–F6 and F10 in both the SS3 and the CSI forms (plus the Linux console form). Test: `tests/terminal/keys.test.ts` (4 tests); `tests/bbs/transport.test.ts` updated for the new key type. Files: `lib/terminal/keys.ts`, `backend/bbs/connection.ts`
- [x] 3.2 Session maps each key to its command and draws the pressed cell once. Test: `tests/terminal/session-frame.test.ts` (keys case)

## 4. COMPARE (requirement 5)
- [x] 4.1 Engine `COMPARE`: two verbatim quotes from the archive, with character counts and source lines. Test: `tests/terminal/compare.test.ts` (4 tests). Files: `lib/terminal/compare.ts`, `parser.ts`, `engine.ts`. 2026-12-01: the `compare` effect and the web modal `SourceCompare` were removed (requirement 5.3 withdrawn); the header names the records by event and year.

## 5. Web VER 3 (requirements 6, 7)
- [x] 5.1 Self-host Galmuri woff2 files with `OFL.txt` in `frontend/public/fonts/galmuri/`. Check: `npm run check:public`, license file present. Only `GalmuriMono11.woff2` (489 KB, v2.40.3) is shipped; it covers Hangul too. `check:public` skips `OFL.txt` by exact path because the license names its author with an e-mail address
- [x] 5.2 Canvas renderer uses the dot font for VER 3; capture the main menu in ko and en and check the two-cell alignment. Check: `npm run shot -- terminal-object v1` (the `GO …` column lines up in both languages). At 1920×1080 the font lands on 22 px (2×); at 1440×900 it is 20 px
- [x] 5.3 Monitor (4:3 glass fitted to the grid, chin, stand, desk), no web F-key row; `?term=3`. Built inside `Terminal1998.tsx` with `terminal-object.css`, not as a separate component. Check: grid fills 92% of the glass width at 1440 and 1920; at 390 the page does not scroll sideways (the glass scrolls inside)
- [x] 5.4 Physical F-keys and clicks on row 25. `preventDefault` only for keys on the bar. Check: Playwright probe: F1 shows help, F5 does not reload the page (the ring plays, then 2026), a click on the F6 cell opens the comparison, typed `COMPARE` opens it too (since 2026-12-01 both print the comparison in the terminal instead of opening a modal)
- [x] 5.5 Reduced motion: no power-on effect. Check: Playwright with `reducedMotion: 'reduce'` reads `animation-name: none` on the glass

## 6. Parity and records (requirement 8)
- [x] 6.1 Property test: BBS bytes replayed into a fresh `Grid` show the same rows 1 and 25 as the session. Test: `tests/properties/frame-parity.test.ts` (40 random runs, the whole screen compared, frame checked outside the TUI)
- [-] 6.2 SSH capture of the main menu next to the VER 3 capture in `docs/DEMO.md` — not taken; the SSH screen is covered by the transport-parity test (`tests/properties/frame-parity.test.ts`) and the dial-in transcript in `docs/DEMO.md`, and the BBS stays on loopback (issue #1)
- [x] 6.3 DEVLOG entry: what the spec, tests and hooks caught (`docs/DEVLOG.md`, 2026-11-30, spec 06)
