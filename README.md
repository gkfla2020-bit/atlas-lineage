# ATLAS Lineage

A source-grounded archive of where the 18 companies of the Daewoo Group went after the group
broke up in 1999–2000, set beside 10 selected U.S. case studies built from SEC filings.
Visitors read it through a working 1998 Korean PC-communication terminal and a 2026 lineage
graph, and every fact links to the source it came from.

[![Live](https://img.shields.io/badge/live-al.sedaily.ai-1f6feb?style=flat-square)](https://al.sedaily.ai)
[![Kiroween 2026 · Resurrection](https://img.shields.io/badge/Kiroween%202026-Resurrection-8957e5?style=flat-square)](https://kiroween.devpost.com/rules)
[![tests](https://img.shields.io/github/actions/workflow/status/gkfla2020-bit/atlas-lineage/ci.yml?label=tests&style=flat-square)](https://github.com/gkfla2020-bit/atlas-lineage/actions/workflows/ci.yml)
[![MIT](https://img.shields.io/github/license/gkfla2020-bit/atlas-lineage?style=flat-square)](LICENSE)

Kiroween 2026, Resurrection category · submitted by Seoul Economic Daily (Organization) · MIT.

Main menu of the 1998 terminal, as the browser, SSH and telnet clients draw it — numbered menus
in KS X 1001 boxes on an 80×25 grid:

```text
   _  _____ _        _    ____
  / \|_   _| |      / \  / ___|
 / _ \ | | | |     / _ \ \___ \
/ ___ \| | | |___ / ___ \ ___) |
/_/   \_\_| |_____/_/   \_\____/   L I N E A G E
==============================================================================
 SEOUL ECONOMIC DAILY ARCHIVE BBS
 DAEWOO GROUP 1967-2000 ·  GUEST ·  2026-12-03
 18 COMPANY RECORDS ·  87 EVENTS ·  83 SOURCES (PUBLIC DATA)
==============================================================================
 ATLAS LINEAGE :: MAIN MENU
 ┌ ─  START HERE ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐   ┌ ─  LINEAGE ·  SOURCES ─ ─ ─ ─ ─ ─ ┐
 │   1. Find by today's name         │   │   4. Lineage tree 1998 -> 2026    │
 │   2. The story 1998 -> 2000       │   │   5. Primary sources              │
 │   3. Daewoo Group 1998 (KFTC 37)  │   │                                   │
 └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘   └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
 ┌ ─  COMPARE ·  2026  ─ ─ ─ ─ ─ ─ ─ ┐   ┌ ─  NEWS ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
 │   6. Korea vs 10 U.S. cases       │   │   8. Seoul Economic Daily news    │
 │   7. Open the 2026 graph          │   │                                   │
 └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘   └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
```

## Demo video

[![ATLAS Lineage demo — the 1998 terminal and the 2026 lineage graph](https://img.youtube.com/vi/0P7mAbgvydE/maxresdefault.jpg)](https://youtu.be/0P7mAbgvydE)

**Demo · 2:37 · [YouTube](https://youtu.be/0P7mAbgvydE)** — the walkthrough on the live site: dial
in to 1998, trace Daewoo International → POSCO International one event at a time, watch the line
drop in 1999, redial 2026, and check one record's sources in the microfilm reader.

## Live experience

**https://al.sedaily.ai** — live, no login, no install (checked 2026-12-03). A static site on
S3 + CloudFront deployed from `main`; *Ask the archive* is a serverless function behind
`/api/ask`. The SSH and telnet terminal is separate and local ([docs/DEPLOY.md](docs/DEPLOY.md)).

Two interfaces, one command engine and one dataset:

- **1998 PC-communication terminal.** An 80×25 character grid drawn on canvas, numbered menus in
  KS X 1001 boxes, and commands on the archive's real records. You dial in with `ATDT 1998`, press
  a number, and hang up with `NO CARRIER`.
- **2026 lineage graph.** A time-aware succession graph (1998–2026) with path highlight, a year
  bar, an inspector that shows the checked event's sources and status first, and a shareable
  address (`?v=old&co=…&ev=…&yr=…`).
- **The same screen off the browser.** `npm run bbs` serves the identical terminal over SSH and
  telnet on loopback; the web adds only the monitor around the grid.

## The archive, counted

| Archive | Companies | Events | Sources |
|---|---:|---:|---:|
| Daewoo Group, 1998–2026 | 18 | 87 | 83 |
| U.S. case studies, SEC EDGAR | 10 | 44 | 85 |

- 21 gaps in the Korean record are shown as gaps ("Being verified / 확인 중"), not filled in from
  general knowledge.
- A source counts as verified only when its excerpt is found word for word on the page.
  `열람 확인·검수 전` means only that a source page was opened.
- Every U.S. quote was matched against the filing text; the filings themselves are not stored.
- A company's 2026 status is one of four states — Still here, Last known, Ended, Record gap —
  counted over the 18 paths.

`npm run validate:data` re-counts all of this on every run: time order, cycles, mandatory
sources, excerpt rules, gaps.

## Try it in 30 seconds

No function keys needed. The main menu is a numbered BBS menu: type **1**–**8** and press Enter
(a phone can tap the menu line). The keys printed on the screen's last line (`F4 Trace`,
`F5 2026`, …) also run on a mouse click. Every command can be typed in full; `HELP` lists them.

The menu numbers, as the terminal prints them: **1** find by today's name · **2** the story
1998 → 2000 · **3** Daewoo Group 1998 (KFTC 37) · **4** lineage tree 1998 → 2026 · **5** primary
sources · **6** Korea vs 10 U.S. cases · **7** open the 2026 graph · **8** Seoul Economic Daily news.

1. Open https://al.sedaily.ai/. No login. A black modem screen (`ATZ`, `OK`, `ATDT 1998`) waits:
   press **Enter the archive** or any key for the connect sound, or wait 5 seconds to go in without
   sound. `?prologue=0` opens the terminal directly.
2. Type **4** and Enter: the lineage tree, 1998 → 2026. Or type `PATH Daewoo International` —
   the `F4 Trace` key on the screen's last line does the same: the trading arm's path, Daewoo
   International → POSCO International, one numbered step per recorded event.
3. Type a **number**: that step's article prints in the terminal, in full for a Seoul Economic Daily
   article. A Yonhap story carried on sedaily.com shows our own one-sentence summary instead.
   On a phone, the key bar under the monitor sends the same keystrokes (numbers, F-keys), and the
   numbered menu lines can be tapped.
4. Type **7** or `TO 2026` (or `F5`): the line hangs up (`ATH0`, `NO CARRIER`) and dials 2026. The 3D
   world then plays the story by itself, eleven chapters from 1998 to 2026, and ends with the four
   states of the 18 traced companies.
5. Pick a company and **check the record**: the explorer shows its lineage, each event's sources
   and the gaps; `Read the original` opens the source in the microfilm reader.
6. Type **6** or `GO US`: the 10 selected U.S. case studies, each labelled by its own events
   (for example Kodak: `Chapter 11, 2012 · emerged 2013`).
7. Type `ABOUT` for the project, the live site and the demo video on one screen.

## What is resurrected

The interaction grammar of 1990s Korean dial-up PC communication: dial in (`ATDT`), pick from
numbered menus, type commands, hang up (`NO CARRIER`). It is not a costume: one command engine
draws the 80×25 screen, and the same screen reaches the browser, SSH and telnet. Daewoo is the
first case the grammar is used on, not the thing being revived.

**Why it matters.** People start from a company name they know today, not from history. The
archive connects that name to the time, the relations, the evidence and the gaps behind it, so
anyone can check where it came from.

## What is in the repository

Written for Kiroween 2026 in this repository (MIT, see LICENSE):

- **1998 terminal.** An 80×25 character grid drawn on canvas (CP949 widths, 500-line
  scrollback), BBS navigation (numbered menu, `GO <code>`, [N]/[P]/[Q] paging) and commands on
  real data: `TRACE 37`, `WHOIS`, `LINEAGE`, `SOURCE`, `EVENT <year>`, `READ <no>`, `GAPS`,
  `NEWS <company>`, `GO US`, `COMPARE`, `TO 2026`, `ABOUT`. Each lineage step is tagged [ENTITY]
  (the company changed) or [BUSINESS] (a business moved elsewhere) and carries its source IDs.
  2400 bps streaming is an option (`2400 BPS` button or F2); it is off at start.
- **First screen.** The connect screen (`ATDT 1998`, `CONNECT 2400`) and the 1998 terminal object:
  a 4:3 monitor whose screen carries a status line on row 1 and the function keys on row 25.
- **Phones.** Touch copy ("Tap to connect"), a key bar under the monitor and tappable menu lines
  that send the keystrokes a typist would (`lib/terminal/touch.ts`), so the engine and the SSH
  screen stay unchanged.
- **First-visit preview** (`?entry=trace`). Start from a company you know today, see its one-line
  lineage, then the event and the evidence. The visitor default is unchanged until it is tested.
- **Read it in Seoul Economic Daily articles.** `ARTICLES <company>` (menu item 8) lists one
  company's events in date order, each source once, with the 2026 status at the end. A number
  prints the article: `FULL <source id>` for a Seoul Economic Daily article (full text),
  `READ <event> TEXT` for a wire story (our summary). The 2026 explorer shows the same list
  ("Read it in Seoul Economic Daily articles"); a click opens the microfilm reader with the full
  text.
- **10 selected U.S. case studies.** Ten US companies traced from SEC EDGAR primary filings:
  44 events and 85 sources, all 85 quotes found in the filing text. They are labelled by event
  (Chapter 11 filing, emergence, spin-off, acquisition), never by a survived/dead binary. A
  filing shows its fiscal year and its filing date apart, e.g. `FY1998 10-K · filed Mar 31, 1999`.
- **2026 view: the 3D world.** One time axis (below is the past). Today's groups stand as towers,
  the 1998 group lies in the chamber below, the U.S. cases sit across the water. **Watch** plays
  eleven recorded events with a moving camera; the answer card counts the four states (Still here,
  Last known, Ended, Record gap) from the 18 paths.
- **2026 view: the explorer.** Where a visitor checks the record: the lineage graph (zoom, pan,
  path highlight, year bar), the checked event's sources and status first, the gaps, and a
  shareable address (`?v=old&co=…&ev=…&yr=…`). `TO 2026` keeps the company looked up in the
  terminal selected.
- **Seoul Economic Daily English articles.** `tools/collect-en-sitemap.ts` reads the public
  sitemaps of en.sedaily.com and keeps the article addresses whose headline or address names a
  company of the archive (`data/sources/en-sedaily-index.json`). They appear in `NEWS`, `PATH`
  and the inspector; a number (`TEXT <address>`) prints the English article in the terminal.
- **Story and the line drop.** `STORY 1998/1999/2000`. After the 1999-08-26 workout line the
  connection drops (`NO CARRIER`); a visitor who saw it continues the 2026 Watch from chapter 5
  (`CONNECT 2026 · continuing from 2000`). `BYE` hangs up at the end.
- **Ask the archive.** Answers about any of the 18 companies, a year or a date with no outside
  knowledge: it strings together the archive's own sentences, each with its source. A language
  model (Amazon Bedrock, from a serverless function) may word the answer, but only from those
  sentences: a citation check drops any sentence without a source or with a number the records do
  not contain. The terminal `ASK` uses the rules only. If the records do not cover a question (a
  gap, a price, a prediction) it says so and why.
- **1998 time machine** (`TUI 1998`): six years, each with the year's split structure and the
  sources behind each line.
- **Real dial-in.** The same session over SSH and telnet: `npm run bbs`, then
  `ssh -p 1998 guest@127.0.0.1` (no password) or `telnet 127.0.0.1 2323`. Loopback only; shells,
  exec, SFTP and forwarding are refused.
- **Checks and Kiro files.** Validator, source rules as code, privacy guards, MCP server
  (`lineage-archive`), tests, and the `.kiro/` specs, steering and hooks
  ([docs/kiro/README.md](docs/kiro/README.md)).

## Source-grounding rules

Full rules: `.kiro/steering/journalism-grounding.md`, `.kiro/steering/design-copy-rules.md`
and `data/notes/daewoo-source-ledger.md`.

- Every fact needs an accepted source: a Seoul Economic Daily article, an article by a news
  outlet listed in BIGKinds (decided by the outlet that wrote the story and confirmed by a
  person), or an official record (Korea Fair Trade Commission, DART, courts, Official Gazette,
  SEC). Press releases and other media are used only as date cross-checks and search hints.
- A source counts as verified only when its excerpt is found word for word on the page.
- Other outlets' articles (a wire story carried on sedaily.com counts as the wire service's)
  are shown without an excerpt, with our own sentence.
- Nothing unverified is shown as fact. Missing items are gaps.
- Outcomes are named by event and year, not by a survived/dead binary.

The same rules run as code, not only as text: `quote-over-200`, `wire-excerpt`, `no-sources` and
`crosscheck-quote` in `scripts/validate-data.ts` fail the build on a violation.
`npx tsx scripts/demo-blocked.ts` reruns the block on a copy of the data in memory — a pasted
wire excerpt and an unsourced event are both refused, and the archive itself passes.

## How Kiro shaped the build

The `.kiro/` folder is part of the repository, not an afterthought. Every claim below has a file
behind it; the full mapping is [docs/kiro/README.md](docs/kiro/README.md).

| Kiro feature | Where it lives | What it decided |
|---|---|---|
| Specs | `.kiro/specs/` — 9 specs, each with requirements, design and tasks | Designs were compared before code: spec 04 (terminal → dashboard continuity) weighed three state-transfer designs and kept resolution in the isomorphic engine; spec 06 picked one of three directions. Task lists use `[x]` built, `[~]` built differently, `[-]` not built on purpose with the reason on the line, `[ ]` open and owned. |
| Steering | `.kiro/steering/` — 9 files, 4 always on | `journalism-grounding.md` dropped a company whose only source answered 404, kept `founder` empty where every article said "the late Chairman", and refused a Daewoo Motor → GM Korea edge that no fetched article states. |
| Hooks | `.kiro/hooks/` — 13 hooks in 10 files | Typecheck on save, lineage and US-corpus validation, i18n parity, terminal/BBS and archivist tests, and guards against committing private research or hiding `.kiro` in `.gitignore`. |
| MCP | `.kiro/settings/mcp.json` → `scripts/mcp/lineage-mcp.ts` | `lineage-archive`: 6 tools over the same terminal engine — `validate_lineage`, `search_archive`, `trace_affiliate`, `list_gaps`, `check_i18n` (read-only, auto-approved) and `run_terminal_command` (asks first). |

Two findings worth naming, because they are in the record rather than in the pitch:

- The Kiro IDE's hook triggers were **not observed** firing in two probes (Kiro Crew, Kiro CLI
  3.1.0). The same checks therefore also run as `npm run verify` and in CI, so nothing depends on
  one surface. The open item is spec 05, task 8.3.
- Spec 04 Research Ingest is **deferred** and marked box by box. Only its two guards are built;
  the rest is design material the decision was made from.

## Quick start

Node 20.9 or later. No `.env` file is needed: without `ATLAS_PRIVATE_DIR` the app runs on the
public data.

```bash
npm install          # or npm ci for the locked tree
npm run dev          # http://127.0.0.1:3998 (loopback only)
npm test             # 686 tests in 81 files
```

The same terminal over SSH and telnet (loopback only):

```bash
npm run bbs
ssh -p 1998 guest@127.0.0.1     # no password
telnet 127.0.0.1 2323
```

Everything CI runs, in one command:

```bash
npm run verify       # typecheck, tests, data validation, i18n, .gitignore, privacy guard, build
npm run check:public # no internal material tracked or unignored
```

Public demo build (public data only): `npm run build && npm start`, or `npm run build:static`
for a plain static site (`site/`) on S3 + CloudFront ([docs/DEPLOY.md](docs/DEPLOY.md)).

Branch names and the PR flow: [docs/BRANCHING.md](docs/BRANCHING.md). Demo path and video notes:
[docs/DEMO.md](docs/DEMO.md). Design decisions with before/after images: [docs/design](docs/design).

## Materials used

| Material | In the public data | How it is shown |
|---|---|---|
| Seoul Economic Daily articles (www.sedaily.com) | 65 | excerpt of up to 200 characters, publisher, reporter, input date, link |
| Seoul Economic Daily English edition (en.sedaily.com) | 13 cited + 811 sitemap addresses | cited: excerpt of up to 30 words; sitemap: address and date, headline only where the sitemap gives one |
| Seoul Economic Daily market notices | 2 | as articles |
| Yonhap stories carried on sedaily.com | 3 | no excerpt: our own sentence, publisher, date, title, link |
| Full text of the 80 Seoul Economic Daily sources above and of the en.sedaily.com articles the terminal lists (`NEWS`, `PATH`: the latest 8 per company, 108 on 2026-11-30; 188 files in all) | not in the repository | shown in the app only, in the terminal and the microfilm reader, with Seoul Economic Daily's approval (2026-11-30): `npm run fetch:fulltext` writes the git-ignored `frontend/public/fulltext/` before a build; wire stories are left out |
| SEC EDGAR filings | 85 | excerpt of up to 30 words, form, fiscal period, filing date, hashes |

- **BIGKinds.** Not accessed by this software, and no BIGKinds content is stored. "An outlet
  listed in BIGKinds" is one of the source rules (`.kiro/steering/journalism-grounding.md`); in
  the public data the only outlets are those in the table above. Any BIGKinds search is done by a
  person.
- **Private research** (the 1998 roster of 37 affiliates and research records) stays outside
  the repository and appears only on a local development machine that has it
  (`ATLAS_PRIVATE_DIR`). `npm run check:private` fails if any of it is committed.

Usage by channel:

| Channel | What it may show |
|---|---|
| Repository | Code under MIT; titles and excerpts as in the table, with attribution; no private research, no other outlet's excerpt, no article body |
| Public demo | The production build only (`npm run build` and `npm start`, or the static site): public data; `/api/private-archive` answers 404. Seoul Economic Daily full texts are included when `npm run fetch:fulltext` ran before the build |
| Video | Recorded from the production build, never from a development server connected to private research. Seoul Economic Daily articles and the approved BIGKinds use may appear (approved by the team lead, 2026-11-27) |

## Existing services (not code of this project)

- **ATLAS** (https://en.sedaily.com/atlas) is Seoul Economic Daily's English service and existed
  before the contest. This repository uses only its group IDs
  (`data/verification/atlas-groups.json`) and links to its group pages, and contains no ATLAS
  code. A live connection to ATLAS or en.sedaily.com: Planned integration.
- **en.sedaily.com** and **www.sedaily.com** are read only. The app itself requests nothing from
  them. `tools/collect-en-sitemap.ts` reads the public sitemaps of en.sedaily.com
  (`sitemap-index.xml` and the sitemaps it lists); `tools/fetch-fulltext.ts` opens the article
  pages the app lists, 2 seconds apart, to build the git-ignored full-text files. Nothing is
  written to either site.
- **SEC EDGAR** filings are public records, read with `tools/collect-sec.ts` (filings cached
  under the git-ignored `.cache/`, only excerpts of up to 30 words and hashes committed).
- **Open-source libraries** (Next.js, React, React Flow, ssh2 and others in package.json) under
  their own licenses.

Pre-existing work check: the team's ATLAS working material from August and September 2026
(written before 2026-10-30) was compared with this repository on 2026-11-24 (KST): 0 strong
and 0 weak matches; no URL, article number or English-edition article slug is shared. The
check matched strings and word sequences by machine, covered only tracked text files and the
git history of that day, and ran on the branch `handoff/seunghow-1124` before the merge of
2026-11-25. Details: [docs/DEVLOG.md](docs/DEVLOG.md).

## Folder structure

```
frontend/            The web app (Next.js; `next dev frontend`, `next build frontend`)
  app/               app router: layout, page, global styles, icon
  components/        UI: App shell, TopBar, Terminal1998 (own 80×25 canvas), FirstScreenHero,
                     Dashboard2026, dash/ (graph and inspector), Microfilm, DialRing, story screens
backend/             Code that runs on a server
  api/               Ask the archive as a serverless function (validation, limits, Bedrock behind a citation check)
  bbs/               SSH and telnet servers on the same terminal session
lib/                 Shared by frontend, backend and tests (no DOM, no secrets)
lib/archivist/       Ask the archive: facts, rule-based compiler, citation guard, cache, browser client
lib/archive/         Loads the Daewoo and US data, resolves citations, SEC labels, sitemap articles
lib/graph/           2026 graph model, inspector, terminal-to-dashboard focus
lib/terminal/        80×25 grid, ANSI, parser, commands, session, VT output for SSH/telnet
lib/timemachine/, lib/story/   1998 time machine and story screens
data/cache/          answers.json: pre-computed answers for the representative questions
data/groups/         daewoo.json: 83 sources, 18 companies, 87 events, 21 gaps
data/global/         us-corpus.json: 10 US companies from SEC EDGAR
data/sources/        en-sedaily-index.json: en.sedaily.com sitemap addresses (no article text)
data/schema/         event-types.json: event type → 9 axes in 6 display groups (draft, not used on screen)
data/notes/          daewoo-source-ledger.md: every article ID, corrections, open items
data/verification/   atlas-groups.json (ATLAS group IDs), team-check-2026-11-24.json (one-time URL check)
scripts/             Run by CI, hooks and deploys: validators, guards, build, `deploy/`, MCP server
tools/               Run by hand: SEC and sitemap collectors, full-text fetch, research import, review, video
docs/                DEVLOG.md, DEMO.md, kiro/, KIRO_USAGE.md, design/, worklog/
.kiro/               Kiro specs, steering, hooks, MCP settings. Must stay committed.
```

## History

The repository started as a mockup on 2026-11-20 (terminal, lineage graph, a demo archivist with
five prepared answers): [docs/mockup/README.md](docs/mockup/README.md). Development log:
[docs/DEVLOG.md](docs/DEVLOG.md).

## License

- Code: MIT (see LICENSE). Copyright (c) 2026 Seoul Economic Daily.
- Article titles and excerpts in `data/` belong to their publishers. The MIT License does not
  apply to them. See [data/README.md](data/README.md).

## Open decisions

- Who reviews the content of the research events: not assigned yet (reviewed 0).
- Whether judges can dial in to the BBS over the internet: agenda item
  [#1](https://github.com/gkfla2020-bit/atlas-lineage/issues/1). Until then it stays on loopback.
