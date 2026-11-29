# ATLAS Lineage: 1998 Terminal

ATLAS Lineage is a grounded archive of where the companies of the Daewoo Group went after
the group broke up in 1999–2000. Visitors explore it two ways: through a 1998-style
PC-communication terminal (amber or green phosphor, typed commands) and through a modern
lineage graph whose year slider moves from 1998 to today. Every fact links to a verified
source (a Seoul Economic Daily article, an article by a BigKinds-listed news outlet or an
official record), shown in a microfilm-style viewer. It is a Kiroween 2026 entry
(Resurrection category). Version 1 covers the Daewoo Group only.
Built at Seoul Economic Daily, founded in 1960.

**Submitted by Seoul Economic Daily (Organization).**

**Pre-existing work:** ATLAS (https://en.sedaily.com/atlas) is Seoul Economic Daily's English
service and existed before the contest. This repository uses only its group IDs
(`data/verification/atlas-groups.json`) and links to its group pages, and contains no ATLAS code.
The team's ATLAS working material from August and September 2026 (written before 2026-10-30)
was compared with this repository on 2026-11-24 (KST). The group data file, the source
ledger, the data README and the development log were compared with every one of those files,
and then all tracked text files of the repository. While the check ran, a commit added
`docs/KIRO_USAGE.md` and two README lines; those were compared separately with all the
files of that material, with 0 matches. Result: 0 strong matches and 0 weak matches. No URL,
no article number and no English-edition article slug is shared. The files
cover other topics (a commercial-law amendment and capital-market policy, official statistics
on circular shareholding, a few research notes on foreign investors and on other newsroom data
services, and an audit of local folders) and name no Daewoo affiliate.
The check has limits. It matched strings and word sequences by machine, so a reworded overlap
is not ruled out, and its judgement that the files are unrelated rests on a list of names.
Only tracked text files were compared (not untracked files, images or other binary files),
only the git history that existed then (not the commits from before the 2026-11-23 history
rewrite, and not the work done after the check), and in the whole-repository comparison only
the latest of the four versions of the research summary was used. A file's date is the time it
was last written, not the time it was created. Other material from before the contest period,
outside that list, was not checked. The check ran on the branch `handoff/seunghow-1124` before
it was merged with the terminal work on 2026-11-25; the files that came from the terminal side
were not part of it.

**Status (2026-11-25): prototype. The 2026-11-24 handoff branch and the terminal work are
merged** (see [docs/HANDOFF.md](docs/HANDOFF.md) and [docs/DEVLOG.md](docs/DEVLOG.md)).

- **1998 Korea pre-DART Dial-up Terminal.** A real 80×25 character grid drawn on canvas (CP949
  widths, 500-line scrollback). It dials in (`ATZ` → `ATDT 1998` → `CONNECT 2400`) and streams at
  2400 bps; [FAST] or F2 turns that off (remembered), any key skips. BBS navigation: numbered main
  menu, `GO <code>`, bare numbers to pick from lists, [N]/[P]/[Q] paging.
- **Commands on real data:** `TRACE 37`, `WHOIS`, `LINEAGE`, `SOURCE`, `GO US`, `TO 2026`. WHOIS and
  LINEAGE open with owner changes, years, fate of the 1998 entity and source count, and tag each
  step [ENTITY] (the company changed) or [BUSINESS] (a business moved elsewhere). WHOIS then shows
  the company information and a year-by-year flow 1998 → 2026, one line per step; LINEAGE shows
  the full tree with the source IDs of every step.
- **10 selected U.S. case studies.** Ten US companies, labelled by event (Chapter 11 filing, emergence, spin-off, acquisition), traced
  from SEC EDGAR primary filings: 44 events and 85 sources; all 85 quotes were found in the
  filing text. US WHOIS adds headcount and revenue as filed and the major acquisitions and sales.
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

See [docs/DEVLOG.md](docs/DEVLOG.md), [docs/kiro/README.md](docs/kiro/README.md) (how Kiro specs, steering, hooks and MCP shaped the project) and [docs/source-access-check.md](docs/source-access-check.md).

## Run it locally

```
npm install
npm run dev
```

Open http://127.0.0.1:3998 (the dev server binds to loopback only). Node 20.9 or later.

`npm test` runs the tests and `npm run typecheck` checks the types. `npm run verify` runs the
same checks as CI. `npm run check:public` checks that no internal material is tracked or
unignored; `npm run check:private` checks that no private research record is in the repository.
Branch names and the PR flow: [docs/BRANCHING.md](docs/BRANCHING.md).

## Folder structure

```
app/                 Next.js app router: layout, page, global styles, icon
components/          UI: App shell, TopBar, Terminal1998 (own 80×25 canvas), Dashboard2026,
                     MorphOverlay, dash/ (graph and inspector), Microfilm, ArchivistPanel
lib/archive/         Loads data/groups/daewoo.json and the US corpus, resolves citations
lib/graph/           2026 graph model and inspector
lib/terminal/        80×25 grid, ANSI, parser, commands, session, VT output for SSH/telnet
lib/mock/            Mockup-only logic: per-year lineage state, prepared archivist answers
lib/lineage, lib/text, lib/sources, lib/types.ts   Shared helpers and data types
server/bbs/          SSH and telnet servers on the same terminal session
data/groups/         daewoo.json: 83 sources, 18 companies, 87 events, 21 gaps
data/global/         us-corpus.json: 10 US companies from SEC EDGAR
data/schema/         event-types.json: event type → 9 axes in 6 display groups (draft, not used on screen)
data/notes/          daewoo-source-ledger.md: every article ID, corrections, open items
data/verification/   atlas-groups.json: ATLAS group IDs read from en.sedaily.com (read-only)
                     team-check-2026-11-24.json: the team's one-time URL check (titles, dates, hashes)
scripts/, tools/     Validator, guards, MCP server, SEC collector
docs/                DEVLOG.md, HANDOFF.md, KIRO_USAGE.md, DEMO.md, mockup/
.kiro/               Kiro specs (01 to 05), steering, hooks, MCP settings. Must stay committed.
```

## Data and source rules (summary)

Full rules: `.kiro/steering/journalism-grounding.md` and `data/notes/daewoo-source-ledger.md`.

- Every fact needs an accepted source: a Seoul Economic Daily article, an article by a news
  outlet listed in BigKinds (decided by the outlet that wrote the story, not by the URL, and
  confirmed by a person), or an official record (a disclosure, public notice, judgment or
  resolution that the Korea Exchange or a government agency publishes as required by law,
  such as Korea Fair Trade Commission, DART, court and Official Gazette records). Company
  and public-institution press releases and other media are used only as date cross-checks
  and search hints.
- A source counts as verified only when its excerpt is found word for word on the page.
  The terminal's `열람 확인·검수 전` label means only that a source page was opened.
- Excerpts: Seoul Economic Daily articles and official records, 200 characters in Korean or
  30 words in English. Other outlets' articles (a wire story carried on sedaily.com counts
  as the wire service's) are shown without an excerpt: our own sentence with the
  publisher, date, title and link. Their verbatim excerpts are kept outside the repository
  for the match check. Publisher, reporter, input date and original link are always shown.
- The publication date is the article page's input date (KST).
- Nothing unverified is shown as fact. Missing items are recorded as gaps and shown as
  "Being verified / 확인 중". Successors are never inferred from general knowledge.
- When an article is corrected (editor's note), its date rests on date cross-checks from
  other records (for example the FSS), which are labelled as cross-checks, not sources.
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

- Code: MIT (see LICENSE). Copyright (c) 2026 Seoul Economic Daily.
- Article titles and the excerpts in `data/` (Seoul Economic Daily articles and official
  records only) belong to their publishers. The MIT License does not apply to them. See [data/README.md](data/README.md).

## Open decisions

- Who reviews the content of the research events: not assigned yet (reviewed 0).
- Whether judges can dial in to the BBS over the internet: agenda item
  [#1](https://github.com/gkfla2020-bit/atlas-lineage/issues/1). Until then it stays on loopback.
