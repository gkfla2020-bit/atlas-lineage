---
inclusion: fileMatch
fileMatchPattern: ["frontend/components/**/*", "frontend/app/**/*", "lib/terminal/**/*", "backend/bbs/**/*"]
---

# Retro UX with accessibility

The 1998 look is the point of the product, but nobody should be locked out by it.

## Terminal aesthetics
- Palettes: PC tongsin blue (the default since 2026-11-30, spec 07: light grey `#E0E0E0` on DOS
  blue `#0000AA`, yellow and cyan for emphasis), amber (`#FFB000` on `#120C00`) and green
  (`#33FF66` on `#001408`). Every colour of each palette exceeds WCAG AA contrast (4.5:1) on its
  background (`tests/terminal/pc-tongsin.test.ts` checks the blue one). Never use dim grey text on
  black for content.
- Scanlines: on by default at low strength (overlay opacity at most 0.08) with a one-click
  toggle in the top bar and the `SCAN OFF` command.
- Flicker: off by default. Never enabled when `prefers-reduced-motion: reduce` is set.
- No blinking text (SGR 5) and no flashing faster than three times per second.
- Simulated modem speed (`BAUD`) is off by default and always cancellable with Ctrl-C.

## Keyboard first
- Everything works without a mouse: the mode switch, the year slider, graph nodes, the
  microfilm viewer (Esc closes, focus returns to the opener) and the archivist.
- Terminal: Up/Down recall history, Tab completes commands and IDs, Ctrl-C cancels,
  Ctrl-L clears. Numbered results can be opened with `OPEN <n>`.
- Visible focus rings in both modes.

## Screen readers
- The web terminal enables xterm.js screen-reader mode from a visible toggle.
- Colour never carries meaning alone: verified vs. gap is also spelled out in text.
- `COLOR OFF` produces plain text for clients that do not support ANSI.

## Layout and text
- Terminal output wraps at the client's width (default 80 columns).
- Hangul and CJK characters are double width. Use the shared `displayWidth()` helper for
  every padding or alignment calculation; never use `string.length` for columns.
- Trees default to ASCII (`+--`, `|`) because box-drawing characters are rendered at
  different widths by different CJK terminals.
- Boxes around menus may use KS X 1001 line characters (`┌─┐│└┘`), as 1990s Korean PC tongsin
  screens did (amended 2026-11-30, spec 07). They are two columns wide (CP949), the web canvas
  draws them as continuous lines, and the VT renderer repositions the cursor after every
  ambiguous-width glyph, so SSH and telnet clients keep the columns either way. Below 80 columns a
  menu falls back to a plain list.
- Modern mode is responsive from 320 px to desktop and keeps the ATLAS design language:
  white or dark surfaces, Pretendard/system sans-serif, accent `#2F56C7` (dark `#7D97F0`).
