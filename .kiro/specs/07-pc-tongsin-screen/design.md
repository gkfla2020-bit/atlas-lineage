# Design: 07 PC Tongsin Screen

## Decisions
- **Korean idiom, English text first.** The screen takes the Korean PC tongsin look (blue, boxes, board lists). Text starts in English, and the Korean sources stay in Korean. For a foreign judge, the result is a BBS they have not seen before; for a Korean reader, it is the screen they remember.
- **Colour lives in the palette, structure in the engine.**
  - The engine already emits 8-colour SGR. The `pc` palette in `lib/terminal/render.ts` maps those colours to the CGA-style values, so every screen turns blue without touching its code.
  - Box lines and board rules are characters emitted by `lib/terminal/navigation.ts` and `engine.ts`. SSH and telnet receive them like any other cell.
- **Line characters.**
  - `┌─┐│└┘` are two columns wide in CP949 (`cp949Width`). The canvas already draws them as continuous rectangles (`BOX_ARMS` in `render.ts`).
  - `VtRenderer` repositions the cursor after ambiguous-width glyphs, so clients that draw them one column wide keep the columns.
  - The steering rule for trees (ASCII) stays.
- **Type.**
  - Neo둥근모 Code reproduces the 8×16 DOS Hangul bitmap, which is closer to 1990s Korean terminals than the Galmuri face of spec 06. It is 40 KB against Galmuri's 489 KB.
  - Galmuri is removed together with its license file and its `check:public` exemption.
- **Sizing.** The grid keeps the spec 06 rule: it fills about 92% of the glass. The font therefore lands on 20 px at 1440×900 and 22 px at 1920×1080, not on a multiple of 16. That is slightly soft, but bigger. Snapping to 16 or 32 px would leave the glass 74% or 140% full.

## Files
- `lib/terminal/render.ts`: `Theme` gains `'pc'`; the `PALETTES.pc` comment records the contrast values.
- `lib/terminal/format.ts`: `A.cy` (cyan). `header()` draws a cyan title bar.
- `lib/terminal/navigation.ts`:
  - `MenuItem.short`: short names for the boxes;
  - `MENU_BOXES`: the groups of the 8 items;
  - `boxTop`, `boxRow`, `boxBottom`: draw the boxes;
  - `mainMenu()` draws the boxes at 80 columns and keeps the old list below that.
- `lib/terminal/engine.ts`: the board layout for `ARTICLES`; `STORY` switches to `pc`.
- `lib/terminal/parser.ts`, `effects.ts`: `COLOR PC | BLUE | 파랑`.
- `frontend/components/App.tsx`, `TopBar.tsx`: the default palette is `pc`; the button cycles PC → AMBER → GREEN → ANSI.
- `frontend/components/Terminal1998.tsx`, `terminal-object.css`: Neo둥근모 Code.
- `frontend/public/fonts/neodgm/`: `neodgm_code.woff2` (v1.601) and `OFL.txt`.

## Tests
- `tests/terminal/pc-tongsin.test.ts`:
  - palette contrast;
  - `COLOR` parsing;
  - box widths, item mapping and the narrow fallback;
  - the framed boot fits between the bars;
  - board rows and widths.
- Snapshots updated: the boot screen (`navigation.snap`) and the HELP attribute runs (`ansi.test`, cyan title bar).
- `tests/terminal/story.test.ts`: STORY now switches to `pc`.
