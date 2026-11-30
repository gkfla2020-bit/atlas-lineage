# Design: 06 Terminal Object

## Numbering
The DEVLOG entry of 2026-11-24 reserved "spec 06" for deployment and "spec 07" for the dashboard port. Neither spec was written: deployment is documented in `docs/DEPLOY.md`, and the dashboard work went through spec 04 and the design studies. This spec therefore takes number 06.

## Decision record
Three directions were compared in `docs/design/botanical-lineage/v9/terminal-object-study.html`:

| | A · desk terminal | B · screen only | C · monitor + in-screen bars (chosen) |
|---|---|---|---|
| Object | monitor, keyboard, desk | none | monitor, desk |
| Same screen on web and SSH | no (web keyboard) | yes | yes |
| Grid text at 1440 px | 22 px, shares height with the keyboard | 33 px | 22 px, about 92% of the glass width |
| Build size | large | small | medium |

C was chosen on 2026-11-30. A puts the interaction into a web-only keyboard, which works against
`product.md` ("not a CSS costume"). B loses the object, and the judges may score from the video
alone (Official Rules, "Testing").

## Where the bars live
The bars belong to the session, not to the web page. That keeps one source of truth for all three
surfaces.

```
lib/terminal/frame.ts      pure: statusLine(state, lang) and keyBar(state, lang) → ANSI strings,
                           each exactly 80 display columns (displayWidth)
lib/terminal/grid.ts       + scroll region (top, bottom), clear inside the region, cursor save/restore
lib/terminal/ansi.ts       + CSI r (DECSTBM), CSI H (CUP), ESC 7 / ESC 8, CSI J inside the region
lib/terminal/session.ts    draws the frame on connect, at each prompt, on speed change, after CLS;
                           suspends it while the TUI is open; PAGE_LINES = 21
lib/terminal/keys.ts       + F1–F6 and F10 sequences
lib/terminal/engine.ts     + COMPARE (text) and its `compare` effect
```

### Drawing the frame
`frameBytes()` writes, in order:
1. `ESC 7` to save the cursor;
2. `CSI 1;1 H`, then the status line;
3. `CSI 25;1 H`, then the key bar;
4. `CSI 2;24 r` to set the scrolling region;
5. `ESC 8` to restore the cursor.

The session feeds these bytes into its own grid. The BBS does not forward them: `connection.ts`
renders the grid with `VtRenderer` (changed cells only, absolute cursor moves), as it already did.
The SSH or telnet client therefore receives the frame as ordinary cells and never needs DECSTBM, so
a client that ignores scrolling regions still shows the bars. Found during task 6.1: parity holds by
construction, and the property test proves it on random input.

### Redraw policy
- The frame is redrawn on connect, after `CLS` / Ctrl-L, on a speed change and at each prompt (the
  clock moves only then).
- There is no timer, so an idle connection stays silent. This matters for the BBS admission limits
  of spec 05: idle sessions cost no bandwidth.

### The TUI
The time machine TUI uses rows 0–23 plus a prompt row. While it is open, the session sends
`CSI r` (reset the region to the full screen) and does not draw the frame. On exit it redraws the
frame. The TUI code itself does not change.

### Pressed-key feedback
On a function key, the session redraws the bar once with that key's label in inverse as well, and
redraws it normal with the next prompt. There is no timer and no blinking.

## Web (terminal VER 3)
- `Terminal1998.tsx` gets `ver === '3'`, rendered by a new `TerminalObject` wrapper: monitor body,
  glass, chin (`ATLAS-98`, line speed, power LED), stand, desk.
- The canvas renderer is unchanged apart from the font stack and a shadow for the phosphor bloom.
- Clicks on row 25 map to keys through the existing hotspot mechanism (`tmHot` is the model): the
  frame module returns the column range of each key cell.
- Physical F-keys: one `keydown` listener on the terminal host. It calls `preventDefault` only for
  the seven keys on the bar.
- Layout: glass 4:3, sized from the grid (80 × cell width + padding), so the grid fills the glass.
  At 390 px the headline stacks above the monitor and the monitor scales down as one unit.

## Font
Galmuri, by Lee Minseo, under SIL OFL 1.1 (verified from the package header on 2026-11-30). The
woff2 files are copied into `frontend/public/fonts/galmuri/` with `OFL.txt`; nothing is loaded from
a CDN at runtime. `GalmuriMono11` covers ASCII and `Galmuri11` covers Hangul. The study showed the
two-cell Hangul alignment holding in HTML. The canvas renderer still has to be checked (task 5.2).

## Testing
- Unit:
  - `frame.ts` widths in both languages, at both speeds;
  - `KeyDecoder` sequences;
  - DECSTBM, CUP and save/restore in `Grid` and `AnsiWriter`;
  - `PAGE_LINES` pagination;
  - TUI suspend and restore;
  - `COMPARE` quotes equal the archive records.
- Property (fast-check): for random command sequences, replay the BBS bytes into a fresh `Grid` and
  compare rows 1 and 25 with the session grid. Also check that no command writes into rows 1 or 25
  except a frame redraw.
- Captures: `npm run shot -- terminal-object v1 --path "/?prologue=0&term=3"` at 1440 and 390, in ko
  and en; one SSH capture for `docs/DEMO.md`.

## Risks
- ~~Old terminal programs that ignore DECSTBM would scroll the bars away.~~ This does not apply:
  the client receives rendered cells, not DECSTBM (see "Drawing the frame").
- Losing two content rows changes page counts. Tests that assert counts are updated in the same task.
