# Requirements: 01 Terminal Resurrection

## Introduction
In 1998 Korean readers reached news and financial data through PC-communication services
(Hitel, Chollian) and early financial terminals: a modem or telnet connection, a menu, and
typed commands on an amber or green screen. This feature brings that access path back as
working technology. One command engine serves three transports: the browser (through a
real terminal emulator), SSH and telnet. A modern analysis mode sits one switch away.

Glossary: *engine* = `lib/terminal/` (parser, commands, renderer, session); *transport* =
web, SSH or telnet adapter; *BBS server* = `backend/bbs/`.

## Requirement 1: Dual-mode switch (F1)
**User story:** As a visitor, I want to flip between the 1998 terminal and the modern
analysis view, so that I can explore the same archive in whichever form suits me.

1.1 WHEN a visitor opens the app without a `mode` parameter THE SYSTEM SHALL show the 1998
terminal mode, in English, with the mode switch fixed at the top of the viewport.
1.2 WHEN the user activates the mode switch by click, Enter, Space or the `MODE` command THE
SYSTEM SHALL change mode without a page reload and SHALL keep the language, the year
cursor and the selected affiliate.
1.3 THE SYSTEM SHALL mirror the current mode and language in the URL (`?mode=terminal|modern&lang=en|ko`)
so a shared link opens the same view.
1.4 WHILE the terminal is focused, THE SYSTEM SHALL keep the mode switch reachable with the
keyboard (Shift+Tab or Esc then Tab).

## Requirement 2: Command language
**User story:** As a terminal user, I want short typed commands, so that I can query the
archive the way 1990s BBS users did.

2.1 WHEN the user enters `HELP` (or `?`) THE SYSTEM SHALL list every command with a one-line
description in the active language.
2.2 THE SYSTEM SHALL support: `LIST`, `TRACE <group|affiliate>`, `YEAR <yyyy>`,
`EVENT <yyyy>`, `EVENTS`, `OPEN <n|eventId>`, `ASK <question>`, `GAPS`, `SOURCES`,
`LANG <en|ko>`, `COLOR <ON|OFF>`, `SCAN <ON|OFF>`, `BAUD <300|1200|2400|9600|OFF>`,
`CLEAR`, `ABOUT`, `MODE` (web only) and `BYE`.
2.3 THE SYSTEM SHALL treat command names case-insensitively and accept documented aliases
(`CLS`, `EXIT`, `LOGOFF`, Korean aliases such as `도움말`, `목록`, `추적`).
2.4 IF the input is empty, unknown or has invalid arguments THEN THE SYSTEM SHALL print a
guidance line (with the closest command when one exists) and SHALL NOT throw or disconnect.
2.5 THE SYSTEM SHALL accept input of any character set; WHEN a line exceeds 512 characters
THE SYSTEM SHALL truncate it and say so.
2.6 WHEN a command lists numbered results THE SYSTEM SHALL remember them so `OPEN <n>`
opens the n-th result.

## Requirement 3: Line editing and navigation
3.1 WHEN the user presses Up or Down THE SYSTEM SHALL recall earlier or later commands
(history of at least 50 entries per session).
3.2 WHEN the user presses Tab THE SYSTEM SHALL complete a unique command name or ID prefix,
or list candidates when the prefix is ambiguous.
3.3 WHEN the user presses Backspace after a double-width character THE SYSTEM SHALL erase
both columns.
3.4 WHEN the user presses Ctrl-C THE SYSTEM SHALL cancel the current line or any paced
output; Ctrl-L SHALL clear the screen; Ctrl-U SHALL clear the line.

## Requirement 4: Real terminal access (Resurrection)
**User story:** As a judge or a former PC-communication user, I want to connect with an
ordinary terminal program, so that the 1998 terminal is a working system, not a costume.

4.1 WHEN the BBS server is running THE SYSTEM SHALL accept SSH connections on
`127.0.0.1:1998` from standard clients (e.g. `ssh -p 1998 guest@127.0.0.1`) without
credentials, and SHALL present the same banner, prompt and commands as the web terminal.
4.2 WHEN the BBS server is running THE SYSTEM SHALL accept telnet connections on
`127.0.0.1:2323`, negotiate server echo, suppress-go-ahead and window size (NAWS), and
strip negotiation bytes from user input.
4.3 THE SYSTEM SHALL produce identical output bytes for the same keystroke sequence on the
web, SSH and telnet transports, apart from transport framing.
4.4 WHEN a client reports its window size (pty-req, window-change or NAWS) THE SYSTEM SHALL
wrap output to that width, clamped to 40–200 columns (default 80).
4.5 THE SYSTEM SHALL refuse SSH `exec`, `subsystem` (including SFTP), agent forwarding and
port forwarding requests, and SHALL never start an operating-system shell.
4.6 THE SYSTEM SHALL bind to the loopback interface unless an explicit host is configured,
close sessions idle for 10 minutes, cap concurrent sessions at 32 and cap input at 4 KB/s
per session.
4.7 THE SYSTEM SHALL generate the SSH host key on first start in `.bbs/` and SHALL NOT commit it.
4.8 WHEN the user enters `BYE` on SSH or telnet THE SYSTEM SHALL print a sign-off line and
close the connection.

## Requirement 5: ASCII lineage tree
5.1 WHEN the user enters `TRACE daewoo` THE SYSTEM SHALL render the group, its affiliates and
each affiliate's verified successor chain as an ASCII tree as of the year cursor.
5.2 THE SYSTEM SHALL use the same lineage engine as the modern graph, so both views show the
same edges for the same year (see spec 02).
5.3 THE SYSTEM SHALL mark affiliates whose successor is unverified as `[gap]` in text, not by
colour alone.

## Requirement 6: Retro visuals and accessibility
6.1 THE SYSTEM SHALL ship amber and green palettes with body-text contrast of at least 4.5:1.
6.2 THE SYSTEM SHALL show scanlines at low strength by default and SHALL offer a one-click
toggle in the top bar and the `SCAN OFF` command.
6.3 THE SYSTEM SHALL keep CRT flicker off by default and SHALL never enable it WHILE
`prefers-reduced-motion: reduce` is active.
6.4 THE SYSTEM SHALL offer a screen-reader mode toggle for the web terminal.
6.5 WHEN `COLOR OFF` is set THE SYSTEM SHALL emit no SGR colour sequences.

## Requirement 7: Languages in the terminal
7.1 THE SYSTEM SHALL render banner, help, prompts and data strings in English or Korean
according to `LANG` (Japanese and Chinese follow after the core features).
7.2 IF a data string is missing in the active language THEN THE SYSTEM SHALL show the English
string followed by `[en]`.

## Requirement 8: Simulated modem speed
8.1 WHEN the user sets `BAUD <rate>` THE SYSTEM SHALL pace output at roughly rate/10
characters per second; `BAUD OFF` (the default) SHALL disable pacing.
8.2 WHEN Ctrl-C is pressed during paced output THE SYSTEM SHALL flush the rest immediately.

## Step 1 addendum (2026-11-23): the grid engine and the six main commands

These requirements supersede the mockup command list where they conflict.

### Requirement S1: A real character grid
1. THE engine SHALL keep a fixed 80×25 cell grid; each cell holds one glyph, foreground and
   background colour (8 colours), inverse and underline.
2. THE engine SHALL measure width by CP949 (KS C 5601 completion form): ASCII = 1 cell, a
   CP949 two-byte glyph = 2 cells. Conjoining jamo and anything CP949 cannot encode SHALL be
   shown as `?`. Text SHALL be NFC-normalised first.
3. WHEN a wide glyph would start in the last column, THE engine SHALL leave that cell blank
   and write the glyph on the next row.
4. THE engine SHALL keep at most 500 scrollback lines, dropping the oldest first.
5. THE web screen SHALL draw this grid itself (canvas); no third-party terminal emulator.

### Requirement S2: Main commands on real data
1. `TRACE 37` and `TRACE 41` SHALL print the same 37-company list (KFTC designation of
   1998-04-15, posted 04-16). `TRACE 41` SHALL add that "41" is the December 1998
   restructuring-report figure and that no company list for it has been verified.
2. `TRACE <any other number>` SHALL print `미수록` and the sources that were checked.
3. `WHOIS <company>` SHALL print the 2026 state and at least one evidence document ID, or
   `미확인` with the gap ID.
4. `LINEAGE <company>` SHALL print the merge/split tree 1998 → 2026.
5. `SOURCE <doc id>` SHALL print title, publisher, date, URL, retrieval date, page hash
   (`수집 승인 대기` until re-collection is approved), excerpt ≤ 200 characters and its sha256.
6. `TO 2026` SHALL request the 2026 view (effect only in Step 1; the graph is Step 3).
7. Every lookup SHALL finish within 300 ms with no loading indicator.

### Requirement S3: Evidence labels
1. Every event SHALL carry `sources[]` (≥ 1) and `verified`. `verified: true` means a
   source page was opened; it is shown as `열람 확인·검수 전` until content review exists.
   `verified: false` is shown as `미확인`.
2. Counts SHALL be reported as measured, never adjusted to a target.

### Requirement S4: Private research stays private
1. Research material and anything derived from it SHALL live only outside the repository
   and be read through `ATLAS_PRIVATE_DIR` on the local machine.
2. `npm run check:private` (hook and pre-commit) SHALL fail when a research record ID, the
   private folder name or a `.docx` file is in the repository.
3. The production build SHALL NOT contain private data; `/api/private-archive` answers only
   in development and only to localhost.

## Step 2 addendum (2026-11-23): pre-DART dial-up identity

### Requirement S5: Dial-up session
1. On first visit THE terminal SHALL show the modem handshake `ATZ` → `OK` → `ATDT 1998` →
   `CONNECT 2400` and stream output at 2400 bps (240 characters per second, 8N1).
2. THE terminal SHALL offer a [2400 BPS | FAST] toggle in the top-right of the bezel and the F2
   key; the choice SHALL be remembered (localStorage `atlas.speed`).
3. WHILE output is streaming, any key or [SKIP] SHALL write the rest at once. Lookups themselves
   SHALL still finish within 300 ms; the streaming is presentation, not waiting.
4. THE bezel header SHALL read "1998 Korea pre-DART Dial-up Terminal" in English.

### Requirement S6: BBS navigation
1. After connecting, THE terminal SHALL show a numbered main menu; `GO <code>` and `GO <n>` SHALL
   open the same screens (`GO MAIN`, `DAEWOO`, `WHOIS`, `LINEAGE`, `SOURCE`, `US`, `2026`).
2. WHEN a screen shows a numbered list, typing a bare number SHALL run that item.
3. Output longer than one screen (23 content lines) SHALL be paged with [N]ext, [P]rev and [Q]uit;
   the pager prompt line SHALL be erased cleanly (no half wide glyph left behind).

### Requirement S7: Summary and layers
1. WHOIS and LINEAGE SHALL start with: owner changes, years from 1998 to the last record, fate of
   the 1998 entity (survived / merged / sold / liquidated / unverified) and the number of sources.
2. Every lineage step SHALL be tagged [ENTITY] (the company itself changed) or [BUSINESS] (a
   business moved to another company).

### Requirement S8: WHOIS year-by-year flow (2026-11-23, user request)
1. After the company information, `WHOIS <company>` SHALL show a year-by-year flow 1998 → 2026:
   one line per recorded step in date order, tagged [ENTITY] or [BUSINESS], ending with the 2026
   line.
2. A step SHALL be marked `*owner change` exactly when the summary counts it (same function).
3. A step without an opened source SHALL be tagged `미확인`; a human review verdict SHALL be shown
   when one exists.
4. WHEN a company split, each branch SHALL show where it is in 2026, or its last verified name and
   date followed by "later unverified".
5. WHEN no step is recorded, the flow SHALL say `미확인` instead of being empty.
### Note (2026-11-23): Requirement 4.4 superseded
The grid is fixed at 80×25 (S1.1), so SSH/telnet clients are not re-wrapped to their window
width. A client smaller than 80×25 gets a one-line notice to enlarge the window.
