# Requirements: 07 PC Tongsin Screen

## Introduction
After spec 06 the terminal was a 1998 object, but its screen still read as a Western amber CRT.
The 1990s Korean online services (PC tongsin) looked different. The product owner supplied
reference screenshots on 2026-11-30, and they show these traits:
- a DOS blue background with light text, and yellow and cyan for emphasis;
- numbered menus grouped in boxes drawn with KS X 1001 line characters, in two or three columns;
- a title bar on each screen, and a command hint line ("이동(GO) 도움말(H) …");
- post lists laid out as boards with column headers;
- DOS Hangul bitmap type (8×16).

Overseas BBSes used a different idiom: black screens, 16 colours and CP437 ANSI art
([Wikipedia: ANSI art](https://en.wikipedia.org/wiki/ANSI_art)). The product tells a Korean
story, so the Korean idiom is the one brought back.

The product owner decided on 2026-11-30:
- keep English as the first-visit language (`product.md`);
- carry the Korean identity through the screen, the original Korean sources and Hangul labels;
- do it thoroughly, even if it takes longer.

Out of scope:
- third-party service names and logos on screen. They are mentioned only in descriptions.
- changing the archive's content. Only layout, colour and type change.

## Requirements

### Requirement 1: PC tongsin palette
1. THE web terminal SHALL offer a `pc` palette: light grey `#E0E0E0` on DOS blue `#0000AA`, with yellow, cyan, green, red, magenta and light blue. It SHALL be the default.
2. Every colour of the palette SHALL reach 4.5:1 on the background (test).
3. `COLOR PC`, `COLOR BLUE` and `COLOR 파랑` SHALL choose it. AMBER, GREEN and ANSI stay available (top-bar button, `COLOR`).
4. The STORY screen SHALL switch to the `pc` palette, as it previously switched to `ansi`.

### Requirement 2: Boxed main menu
1. At 80 columns, the main menu SHALL show its 8 items in four boxes, two per row, drawn with `┌─┐│└┘`. Each line SHALL be exactly 79 display columns (test).
2. Item numbers and the commands they run SHALL not change (test against `MAIN_MENU`).
3. Box titles and the short item names are screen copy. They add no fact.
4. Below the boxes, a yellow hint line and a code line SHALL list how to move (`GO <code>`, `GO MAIN`, `HELP`, `BYE`).
5. Below 80 columns the menu SHALL fall back to the earlier one-line list.
6. With the frame of spec 06 on, the banner, the menu and the prompt SHALL fit between the bars without scrolling (test).

### Requirement 3: Board-style article list
1. At 64 columns or more, `ARTICLES` SHALL print a header row (number, event date, event, article date, kind) and a line rule.
2. Each article SHALL take two lines. Line 1: number, event date, event, article date and kind (`then`, `later`, `2026`, `Yonhap`). Line 2: publisher and reporter, then the article title.
3. Every line SHALL fit 79 display columns. A Yonhap story SHALL be marked and explained as a summary only.

### Requirement 4: Title bars and type
1. Screen title bars SHALL be cyan with background-coloured text.
2. VER 3 SHALL render the grid and the headline in Neo둥근모 Code (SIL OFL 1.1, a TrueType copy of the 8×16 DOS Hangul bitmap face), self-hosted with its license. Galmuri is removed.

### Requirement 5: Steering
1. `retro-ux-accessibility.md` SHALL name the PC tongsin palette and allow KS X 1001 line characters for menu boxes, with the reason why SSH stays aligned.
