# ATLAS Lineage: 1998 Terminal

ATLAS Lineage is a grounded archive of where the companies of the Daewoo Group went after
the group broke up in 1999–2000. Visitors explore it two ways: through a 1998-style
PC-communication terminal (amber or green phosphor, typed commands) and through a modern
lineage graph whose year slider moves from 1998 to today. Every fact links to a Seoul
Economic Daily article, shown in a microfilm-style viewer. It is a Kiroween 2026 entry
(Resurrection category). Version 1 covers the Daewoo Group only.

**Status (2026-11-23): prototype, Step 2.**

- **1998 Korea pre-DART Dial-up Terminal.** A real 80×25 character grid drawn on canvas (CP949
  widths, 500-line scrollback). It dials in (`ATZ` → `ATDT 1998` → `CONNECT 2400`) and streams at
  2400 bps; [FAST] or F2 turns that off (remembered), any key skips. BBS navigation: numbered main
  menu, `GO <code>`, bare numbers to pick from lists, [N]/[P]/[Q] paging.
- **Commands on real data:** `TRACE 37`, `WHOIS`, `LINEAGE`, `SOURCE`, `GO US`, `TO 2026`. WHOIS and
  LINEAGE open with owner changes, years, fate of the 1998 entity and source count, and tag each
  step [ENTITY] (the company changed) or [BUSINESS] (a business moved elsewhere). WHOIS then shows
  the company information and a year-by-year flow 1998 → 2026, one line per step; LINEAGE shows
  the full tree with the source IDs of every step.
- **Korea vs US.** Ten US companies (five that thrived, five that went through Chapter 11) traced
  from SEC EDGAR primary filings. All 37 quotes were matched against the filing text.
- **1998 time machine TUI.** `TUI 1998` (or the chip) opens a second 1998 screen: a six-step year
  bar (`←`/`→`, clickable) from 1998 to 2026 with the year-linked clock and a survival counter, the
  year's split structure with a `░▒▓█` water channel on the left, and a three-layer story on the
  right (`[1]` what happened, `[2]` money, stakes and actors, `[3]` 2026 fallout and GAP reasons).
  `[GAP]` rows open an audit modal with the reason and the collected source IDs. `P` prints the
  archive report on a dot printer and saves it as `.txt`; `S` turns retro Web Audio cues on
  (off by default); the CRT texture is 3.5 % scanlines with a 0.08 s afterglow on year changes.
  1998–2000 use the period names, 2023–2026 the names in use today.
- **2026 view.** `TO 2026` turns the terminal's glyphs into the nodes of a dark knowledge graph
  (zoom, pan, lineage-path highlight, evidence inspector, year slider) in about three seconds.

- **Real dial-in.** The same session runs over SSH and telnet: `npm run bbs`, then
  `ssh -p 1998 guest@127.0.0.1` (no password) or `telnet 127.0.0.1 2323`. Bound to loopback by
  default; shells, exec, SFTP and forwarding are refused.
- **Kiro MCP server.** `.kiro/settings/mcp.json` starts `lineage-archive` (validate, search, trace,
  gaps, i18n, run a terminal command), read-only and public data only.

See [docs/DEVLOG.md](docs/DEVLOG.md) and [docs/source-access-check.md](docs/source-access-check.md).

## Run it locally

```
npm install
npm run dev
```

Open http://127.0.0.1:3998 (the dev server binds to loopback only). Node 20.9 or later.

`npm test` runs the tests and `npm run typecheck` checks the types.

## Folder structure

```
app/                 Next.js app router: layout, page, global styles, icon
components/          UI: App shell, TopBar, Terminal1998 (own 80×25 canvas), ModernAtlas,
                     LineageGraph (React Flow), LineageList (narrow screens),
                     CompanyPanel, ArchivistPanel, Microfilm
lib/archive/         Loads data/groups/daewoo.json and resolves citations to sources
lib/mock/            Mockup-only logic: per-year lineage state, prepared archivist answers
lib/terminal/        Command engine (HELP, LIST, TRACE, EVENT, READ, ASK, GAPS, ...) -> ANSI text
lib/lineage, lib/text, lib/sources, lib/types.ts   Shared helpers and data types
data/groups/         daewoo.json: 56 sources, 18 companies, 62 events, 21 gaps
data/notes/          daewoo-source-ledger.md: every article ID, corrections, open items
data/verification/   atlas-groups.json: ATLAS group IDs read from en.sedaily.com (read-only)
scripts/research/    Article fetch and cache-search tools used to verify sources
docs/                DEVLOG.md, mockup/ (notes and screenshots)
.kiro/               Kiro specs (01 terminal, 02 lineage graph, 03 AI archivist),
                     steering, hooks, MCP settings. Must stay committed.
```

## Data and source rules (summary)

Full rules: `.kiro/steering/journalism-grounding.md` and `data/notes/daewoo-source-ledger.md`.

- Every fact needs a Seoul Economic Daily article. Seoul Economic Daily is a BigKinds
  member, so excerpts of up to 200 characters from other outlets carried on its pages
  (Yonhap included) may be quoted. Publisher, reporter, input date and original link are
  always shown.
- The publication date is the article page's input date (KST).
- Nothing unverified is shown as fact. Missing items are recorded as gaps and shown as
  "Being verified / 확인 중". Successors are never inferred from general knowledge.
- Records from other publishers (FSS, Yonhap's own site) are used only as date
  cross-checks. When an article is corrected (editor's note), its date rests on those
  cross-checks, which are labelled as not being Seoul Economic Daily sources.
- en.sedaily.com is read-only. Nothing in this repository writes to production systems.

## Handoff mockup scope (2026-11-20)

This section describes the mockup this repository started from. The status at the top of
this file is current.

Included: the 1998 terminal with working commands (HELP, LIST, TRACE daewoo, TRACE <no>,
EVENT <year>, READ <no>, ASK, GAPS, LANG, COLOR, CRT, CLS, MODERN); the modern lineage graph
with year slider and playback (vertical tree below 720px); the microfilm article viewer; a
demo AI archivist with five prepared answers and a fixed reply for questions outside the
archive; "View on Sedaily ATLAS" links on successor cards; English and Korean.

Not in the mockup: real SSH/telnet server, Bedrock (live AI), rate limiting, Japanese and
Chinese, property-based tests and hook automation, live ATLAS integration, deployment. Since
added: the SSH/telnet BBS, property-based tests and hooks. Still not included: Bedrock, Japanese
and Chinese, live ATLAS integration, deployment.

Mockup notes and the real-versus-temporary data list: [docs/mockup/README.md](docs/mockup/README.md).
Screenshots: [docs/mockup/screens/](docs/mockup/screens/).

## License

MIT (see LICENSE). Copyright holder: Seoul Economic Daily (product owner's decision,
2026-11-23).

## Open decisions

- Who reviews the content of the research events: not assigned yet (reviewed 0).
- Whether judges can dial in to the BBS over the internet: agenda item
  [#1](https://github.com/gkfla2020-bit/atlas-lineage/issues/1). Until then it stays on loopback.
