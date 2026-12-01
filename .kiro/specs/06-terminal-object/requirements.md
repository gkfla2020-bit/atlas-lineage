# Requirements: 06 Terminal Object

## Introduction
The 1998 gate (terminal VER 2) reads as a dark web card with an amber terminal inside, not as a
1998 terminal. The design study `docs/design/botanical-lineage/v9/terminal-object-study.html`
compared three directions; direction C was chosen on 2026-11-30 against the Kiroween judging
criteria (Potential Impact, Technological Implementation, Design, Innovation/Idea, Presentation)
and `product.md` ("The 1998 terminal is not a CSS costume").

Direction C has two parts:
1. **The screen gains a status line and a function-key bar drawn by the engine.** They are
   characters in the 80×25 grid, so the browser, SSH and telnet show the same screen. The web
   F-key buttons go away.
2. **The web wraps that screen in a 4:3 monitor** (bezel, chin with the ATLAS-98 plate, stand,
   desk). Over SSH or telnet, the visitor's own terminal window is the monitor.

Current architecture, for reference:
- `lib/terminal/grid.ts`: an 80×25 `Grid` with scrollback. `lib/terminal/ansi.ts` (`AnsiWriter`)
  understands SGR (`CSI … m`) only.
- `lib/terminal/session.ts`: `TerminalSession` queues ANSI text and pumps it into the grid.
  `PAGE_LINES = ROWS - 2` (one command line, one page hint).
- `lib/terminal/keys.ts`: `KeyDecoder` turns SSH and telnet bytes into keys. F2 is the only
  function key it knows.
- `lib/timemachine/screen.ts`: the 1998 time machine TUI draws rows 0–23 and leaves row 24 for
  the prompt.
- `frontend/components/Terminal1998.tsx` renders the grid on a canvas. VER 2 adds a web F-key row
  (`.fkeys`).

Out of scope: the 2026 screens, the archive data, the reading room (off since #108), and the demo
video.

## Requirements

### Requirement 1: A status line on row 1
**User story:** As a visitor, I want the line state at the top of the screen the way a 1990s
terminal program showed it, so that the screen itself tells me where I am.

#### Acceptance criteria
1. THE session SHALL draw a status line on row 1, in inverse video, exactly 80 display columns wide (measured with `displayWidth()`).
2. THE status line SHALL show, in this order: `ATLAS-98`, the line speed (`2400 BPS` or `FAST`), the connection time `HH:MM:SS`, the guest label, and the public-data label. Fields are separated by ` | ` (ASCII, per `retro-ux-accessibility.md`).
3. THE status line SHALL use the session language for its labels (`손님` / `GUEST`, `공개 데이터만` / `public data only`).
4. WHEN the line speed changes (F2, `SPEED`), THE session SHALL redraw the status line.
5. THE connection time SHALL be redrawn when a prompt is printed. It SHALL NOT be redrawn on a timer, so an idle SSH or telnet session receives no bytes.
6. THE status line SHALL contain no fact about the archive. It is product metadata only (`design-copy-rules.md` rule 1).

### Requirement 2: A function-key bar on row 25
**User story:** As a visitor, I want the keys I can press to be listed on the screen, so that I
can use the terminal without reading help first.

#### Acceptance criteria
1. THE session SHALL draw a function-key bar on row 25: each key number in inverse video, followed by its label, within 80 display columns.
2. THE bar SHALL list only keys that do something: F1 Help, F2 speed, F3 Articles, F4 Trace, F5 2026, F6 Compare, F10 Main. The labels follow the session language.
3. THE F2 label SHALL show the current speed (`2400` or `FAST`).
4. WHEN the narrowest label set does not fit in 80 columns, THE session SHALL shorten labels, never drop a key. A test SHALL check both languages.

### Requirement 3: Content scrolls between the two bars
**User story:** As a visitor, I want the bars to stay put while the content scrolls.

#### Acceptance criteria
1. THE session SHALL set the scrolling region to rows 2–24 (`CSI 2;24 r`, DECSTBM) and keep the bars outside it.
2. THE grid and `AnsiWriter` SHALL implement DECSTBM, CUP (`CSI row;col H`), and save/restore cursor (`ESC 7` / `ESC 8`) so that the browser renders the same bytes an SSH client receives.
3. WHEN the screen is cleared (`CLS`, Ctrl-L, a page change), THE session SHALL clear only the scrolling region and leave both bars intact.
4. THE pager SHALL fit a page into the scrolling region: `PAGE_LINES` becomes 21 (23 rows minus the command line and the page hint). The page counts in existing tests SHALL be updated, not deleted.
5. WHILE the time machine TUI is open, THE session SHALL hide both bars and restore the full 25-row screen. WHEN the TUI closes, THE session SHALL redraw both bars.
6. WHEN the client window is smaller than 80×25, THE existing refusal message (`backend/bbs/connection.ts`) SHALL stay unchanged.

### Requirement 4: Function keys work everywhere
**User story:** As a visitor, I want to press F1 on my keyboard, in the browser or over SSH, and get help.

#### Acceptance criteria
1. `KeyDecoder` SHALL decode F1–F4 (`ESC O P` … `ESC O S`, and `ESC [ 11~` … `ESC [ 14~`), F5 (`ESC [ 15~`), F6 (`ESC [ 17~`) and F10 (`ESC [ 21~`).
2. EACH function key SHALL run the same engine command on every surface: F1 `HELP`, F2 speed toggle, F3 `ARTICLES DAEWOO` (Korean: `ARTICLES 대우`), F4 `PATH Daewoo International` (Korean: `PATH 대우인터내셔널`), F5 `TO 2026`, F6 `COMPARE`, F10 `GO MAIN`.
3. IN the browser, THE terminal SHALL handle the physical F1–F10 keys while it has focus, and SHALL prevent the browser default (for example, F5 reloading the page) only for keys on the bar.
4. IN the browser, a click or tap on a key cell of row 25 SHALL run that key.
5. WHEN a key runs, THE session SHALL show its cell pressed: inverse for one frame, at most once per press. Nothing blinks (`retro-ux-accessibility.md`).

### Requirement 5: COMPARE works as text
**User story:** As a visitor on SSH, I want F6 to show me the two primary sources too.

#### Acceptance criteria
1. THE engine SHALL add a `COMPARE` command. It prints the Enron Chapter 11 filing quote and the Seoul Economic Daily workout excerpt. Each quote is verbatim, with its character count and its source line (publisher, date, link). The header names the two records by event and year (`Enron, Chapter 11 (2001) · Daewoo affiliates, workout (1999)`), not as collapses (`design-copy-rules.md` rule 2; amended 2026-12-01).
2. THE command SHALL take both quotes from the archive records (`us-enron-2001-ch11` and `evt-1999-08-26-workout`) and write no new sentence about either event.
3. ~~IN the browser, `COMPARE` SHALL also emit an effect that opens the `SourceCompare` modal, as F6 does today.~~ Withdrawn on 2026-12-01 (owner decision): the modal laid a modern web card over the 1998 screen and showed something SSH never shows. `COMPARE` stays on the 80×25 screen on every surface; `SourceCompare` and the `compare` effect were removed.

### Requirement 6: The web monitor (terminal VER 3)
**User story:** As a judge watching the video, I want the first frame to look like a 1998 terminal on a desk.

#### Acceptance criteria
1. THE web SHALL add terminal VER 3 behind `?term=3`. VER 2 stays the visitor default until the product owner switches it.
2. VER 3 SHALL draw a 4:3 monitor whose glass fits the 80×25 grid: the grid takes at least 90% of the glass width at 1440×900. It also draws a chin with the `ATLAS-98` plate, a power LED and the line speed, a stand, and a desk surface.
3. VER 3 SHALL NOT show the web F-key row. The bar on row 25 replaces it.
4. THE headline and its line SHALL sit outside the monitor, in the dot font, at 12 px or more.
5. Scanlines stay at or under 0.08 and flicker stays off. The phosphor bloom is a `text-shadow` / canvas shadow only while CRT is on.
6. WHEN `prefers-reduced-motion` is set, THE power-on effect SHALL NOT play.
7. AT 390 px wide, the headline SHALL stack above the monitor, and the grid SHALL stay readable without horizontal scrolling of the page.

### Requirement 7: Dot font
#### Acceptance criteria
1. VER 3 SHALL render the grid with Galmuri (`GalmuriMono11` for ASCII, `Galmuri11` for Hangul), self-hosted under `frontend/public/fonts/` with its SIL OFL 1.1 license text in the same folder.
2. A Hangul syllable SHALL take exactly two cells and an ASCII character one cell, as `displayWidth()` computes. The renderer SHALL be checked against a capture of the main menu in both languages.
3. THE font SHALL be drawn at integer multiples of 11 px wherever the layout allows, so that the dots stay sharp.

### Requirement 8: Same screen on every surface
#### Acceptance criteria
1. A property-based test (fast-check) SHALL generate command sequences and check that rows 1 and 25 of the session grid equal the rows a fresh `Grid` shows after replaying the bytes the BBS connection writes.
2. A unit test SHALL check that clearing the screen, paging and opening or closing the TUI never change the cells of row 1 or row 25 except through a redraw of the bar.
3. `docs/DEMO.md` SHALL record one SSH capture of the main menu next to the VER 3 web capture.
