# Tasks: 07 PC Tongsin Screen

- [x] 1 `pc` palette, the default, with `COLOR PC|BLUE|파랑`; STORY uses it. Test: `tests/terminal/pc-tongsin.test.ts` (palette, parsing); `story.test.ts` updated
- [x] 2 Boxed main menu at 80 columns, with the one-line fallback below that. Test: `pc-tongsin.test.ts` (widths, mapping, fallback, framed boot); `navigation.snap` updated
- [x] 3 Board-style `ARTICLES`. Test: `pc-tongsin.test.ts` (board)
- [x] 4 Cyan title bars; Neo둥근모 Code in VER 3, Galmuri removed. Check: `ansi.test` snapshot updated; `npm run check:public` (license exemption moved to `fonts/neodgm/OFL.txt`)
- [x] 5 Steering amendment in `retro-ux-accessibility.md` (palette, line characters for menu boxes)
- [x] 6 Captures: `npm run shot -- pc-tongsin v1` at 1440 and 390, ko and en
- [-] 7 Later, if wanted: STORY and the TUI still draw ASCII boxes (`+--+`). Converting them to line characters is a separate change — not done on purpose; the submission uses the PC-tongsin menu, and the change is outside this spec's scope.
