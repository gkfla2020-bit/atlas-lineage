# ATLAS Lineage: 1998 Terminal

ATLAS Lineage is a grounded archive of where the companies of the Daewoo Group went after
the group broke up in 1999–2000. Visitors explore it two ways: through a 1998-style
PC-communication terminal (amber or green phosphor, typed commands) and through a modern
lineage graph whose year slider moves from 1998 to today. Every fact links to a verified
source (a Seoul Economic Daily article, an article by a BigKinds-listed news outlet or an
official record), shown in a microfilm-style viewer. It is a Kiroween 2026 entry
(Resurrection category). Version 1 covers the Daewoo Group only.

**Submitted by Seoul Economic Daily (Organization).**

**Pre-existing work:** ATLAS (https://en.sedaily.com/atlas) is Seoul Economic Daily's English
service and existed before the contest. This repository uses only its group IDs
(`data/verification/atlas-groups.json`) and links to its group pages, and contains no ATLAS code.

**Status (2026-11-20): clickable mockup.** The product owner reviews it before deciding on
the full build. See [docs/mockup/README.md](docs/mockup/README.md).

How Kiro was used to build this repository: [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md).

## Run it locally

```
npm install
npm run dev
```

Open http://127.0.0.1:3998 (the dev server binds to loopback only). Node 20.9 or later.

`npm run typecheck` checks the types. `npm test` runs the 32 tests in `tests/`, which cover the
public-file guard; the terminal and BBS tests come with the spec 05 port.

## Folder structure

```
app/                 Next.js app router: layout, page, global styles, icon
components/          UI: App shell, TopBar, Terminal1998 (xterm.js), ModernAtlas,
                     LineageGraph (React Flow), LineageList (narrow screens),
                     CompanyPanel, ArchivistPanel, Microfilm
lib/archive/         Loads data/groups/daewoo.json and resolves citations to sources
lib/mock/            Mockup-only logic: per-year lineage state, prepared archivist answers
lib/terminal/        Command engine (HELP, LIST, TRACE, EVENT, READ, ASK, GAPS, ...) -> ANSI text
lib/lineage, lib/text, lib/sources, lib/types.ts   Shared helpers and data types
data/README.md       Rights notice for the article titles and excerpts in data/
data/groups/         daewoo.json: 56 sources, 18 companies, 62 events, 21 gaps
data/notes/          daewoo-source-ledger.md: every article ID, corrections, open items
data/verification/   atlas-groups.json: ATLAS group IDs read from en.sedaily.com (read-only)
scripts/research/    Article fetch and cache-search tools used to verify sources
docs/                DEVLOG.md, mockup/ (notes and screenshots)
.kiro/               Kiro specs (01 terminal, 02 lineage graph, 03 AI archivist,
                     04 research ingest),
                     steering, hooks, MCP settings. Must stay committed.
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

## Mockup scope

Included: the 1998 terminal with working commands (HELP, LIST, TRACE daewoo, TRACE <no>,
EVENT <year>, READ <no>, ASK, GAPS, LANG, COLOR, CRT, CLS, MODERN); the modern lineage graph
with year slider and playback (vertical tree below 720px); the microfilm article viewer; a
demo AI archivist with five prepared answers and a fixed reply for questions outside the
archive; "View on Sedaily ATLAS" links on successor cards; English and Korean.

Not included yet: real SSH/telnet server, Bedrock (live AI), rate limiting, Japanese and
Chinese, property-based tests and hook automation, live ATLAS integration, deployment.

Mockup notes and the real-versus-temporary data list: [docs/mockup/README.md](docs/mockup/README.md).
Screenshots: [docs/mockup/screens/](docs/mockup/screens/).

## License

- Code: MIT (see LICENSE). Copyright (c) 2026 Seoul Economic Daily.
- Article titles and the excerpts in `data/` (Seoul Economic Daily articles and official
  records only) belong to their publishers. The MIT License does not apply to them. See [data/README.md](data/README.md).
