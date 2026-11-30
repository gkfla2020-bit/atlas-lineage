# ATLAS Lineage

ATLAS Lineage is a grounded archive of where the companies of the Daewoo Group went after
the group broke up in 1999–2000, set beside 10 selected U.S. case studies from SEC filings.
Visitors explore it through a 1998-style PC-communication terminal and a 2026 lineage graph.
Every fact links to its source, shown in a microfilm-style viewer. Kiroween 2026 entry
(Resurrection category), submitted by Seoul Economic Daily (Organization).

Built at Seoul Economic Daily, founded in 1960.

en.sedaily.com: Planned integration.

**Status (2026-11-30):** running at https://al.sedaily.ai/, no login. The repository becomes public
around 2026-12-03. The first screen shows the two cases (`Enron · Chapter 11, 2001` and
`Daewoo affiliates · creditor workout, 1999`) and a `Trace Daewoo` button; the steps below take
about 30 seconds.
## Working URL
https://al.sedaily.ai/ (static site on S3 + CloudFront, deployed from `main`; Ask the archive is a
serverless function behind `/api/ask`). The SSH and telnet terminal is separate and local
([docs/DEPLOY.md](docs/DEPLOY.md)).
## Try it in 30 seconds
1. Open https://al.sedaily.ai/. No login. A black modem screen waits: press any key (or click) to connect, about 7 seconds with the connect sound, and any key skips it. `?prologue=0` opens the terminal directly.
2. Press **F4** (Trace) on the keyboard or on the screen's bottom row (in the earlier frame, `?term=1`,
   click **Trace Daewoo**): the trading arm's
   path, Daewoo International → POSCO International, one numbered step per recorded event.
   `ARTICLES Daewoo International` tells the same story in Seoul Economic Daily articles.
3. Type a **number**: that step's article prints in the terminal, in full for a Seoul Economic Daily
   article. A Yonhap story carried on sedaily.com shows our own one-sentence summary instead.
4. Type `GO US`: the 10 selected U.S. case studies, each labelled by its own events
   (for example Kodak: `Chapter 11, 2012 · emerged 2013`).
5. Type `WHOIS Apple`, then `TO 2026`: the 2026 graph opens with Apple still selected.

## 1. Code built for this project

Written for Kiroween 2026 in this repository (MIT, see LICENSE):

- **1998 terminal.** An 80×25 character grid drawn on canvas (CP949 widths, 500-line
  scrollback), BBS navigation (numbered menu, `GO <code>`, [N]/[P]/[Q] paging) and commands on
  real data: `TRACE 37`, `WHOIS`, `LINEAGE`, `SOURCE`, `EVENT <year>`, `READ <no>`, `GAPS`,
  `NEWS <company>`, `GO US`, `TO 2026`. Each lineage step is tagged [ENTITY] (the company
  changed) or [BUSINESS] (a business moved elsewhere) and carries its source IDs. 2400 bps
  streaming is an option (`2400 BPS` button or F2); it is off at start.
- **First screen.** The two cases side by side and `Trace Daewoo`, which runs
  `ARTICLES Daewoo International` in the terminal.
- **Read it in Seoul Economic Daily articles.** `ARTICLES <company>` (menu item 7) lists one
  company's events in date order, each source once, with the 2026 status at the end. A number
  prints the article: `FULL <source id>` for a Seoul Economic Daily article (full text),
  `READ <event> TEXT` for a wire story (our summary). The 2026 explorer shows the same list
  ("Read it in Seoul Economic Daily articles"); a click opens the microfilm reader with the full
  text.
- **10 selected U.S. case studies.** Ten US companies traced from SEC EDGAR primary filings:
  44 events and 85 sources, all 85 quotes found in the filing text. They are labelled by event
  (Chapter 11 filing, emergence, spin-off, acquisition), never by a survived/dead binary. A
  filing shows its fiscal year and its filing date apart, e.g. `FY1998 10-K · filed Mar 31, 1999`.
- **2026 view.** A lineage graph (zoom, pan, path highlight, evidence inspector, year
  slider). `TO 2026` and the top-bar toggle keep the company looked up in the terminal selected.
- **Seoul Economic Daily English articles.** `tools/collect-en-sitemap.ts` reads the public
  sitemaps of en.sedaily.com and keeps the article addresses whose headline or address names a
  company of the archive (`data/sources/en-sedaily-index.json`). They appear in `NEWS`, `PATH`
  and the inspector; a number (`TEXT <address>`) prints the English article in the terminal.
- **Story and 2026 arrival.** `STORY 1998/1999/2000`, then `TO 2026` (F5), which rings a 1998
  phone once per session before the 2026 arrival: all 18 pieces on one screen
  with today's name, owner changes, splits and the empty seats where the archive has no record.
  The explorer below it holds the graph, the sources and Ask the archive.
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

## 2. Existing services (not code of this project)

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

## 3. Materials used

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

## Clone and run

```
git clone https://github.com/gkfla2020-bit/atlas-lineage.git
cd atlas-lineage
npm ci
npm run dev          # http://127.0.0.1:3998 (loopback only), Node 20.9 or later
```

Public demo build (public data only):

```
npm run build
npm start            # http://127.0.0.1:3998
```

No `.env` file is needed. Without `ATLAS_PRIVATE_DIR` the app runs on the public data.
`npm run build:static` builds a plain static site (`site/`) for S3 + CloudFront
([docs/DEPLOY.md](docs/DEPLOY.md)).

Checks: `npm run verify` (typecheck, tests, data validation, i18n, .gitignore, privacy guard,
build), `npm run check:public` (no internal material tracked or unignored),
`npx tsx scripts/demo-blocked.ts` (the source rules block a pasted wire excerpt and an
unsourced event). Branch names and the PR flow: [docs/BRANCHING.md](docs/BRANCHING.md).
Demo path and video notes: [docs/DEMO.md](docs/DEMO.md). How Kiro specs, steering, hooks and MCP
shaped the project: [docs/kiro/README.md](docs/kiro/README.md).
Design decisions with before/after images: [docs/design](docs/design).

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

## Data and source rules (summary)

Full rules: `.kiro/steering/journalism-grounding.md`, `.kiro/steering/design-copy-rules.md`
and `data/notes/daewoo-source-ledger.md`.

- Every fact needs an accepted source: a Seoul Economic Daily article, an article by a news
  outlet listed in BIGKinds (decided by the outlet that wrote the story and confirmed by a
  person), or an official record (Korea Fair Trade Commission, DART, courts, Official Gazette,
  SEC). Press releases and other media are used only as date cross-checks and search hints.
- A source counts as verified only when its excerpt is found word for word on the page.
  `열람 확인·검수 전` means only that a source page was opened.
- Other outlets' articles (a wire story carried on sedaily.com counts as the wire service's)
  are shown without an excerpt, with our own sentence.
- Nothing unverified is shown as fact. Missing items are gaps, shown as "Being verified / 확인 중".
- Outcomes are named by event and year, not by a survived/dead binary.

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
