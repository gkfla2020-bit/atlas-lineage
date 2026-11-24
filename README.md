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
outside that list, was not checked.

**Status (2026-11-24): clickable mockup, plus the first two groups of the teammate port
(spec 05).** The CP949 width rule, the 80x25 grid, the ANSI writer, the command parser and the
archive layer are in `lib/` and covered by tests, but no screen uses them yet. The BBS, the MCP
server and the 2400 bps terminal are not in this repository. The port is paused; see
[docs/HANDOFF.md](docs/HANDOFF.md). The mockup is described in
[docs/mockup/README.md](docs/mockup/README.md).

How Kiro was used to build this repository: [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md).

## Run it locally

```
npm install
npm run dev
```

Open http://127.0.0.1:3998 (the dev server binds to loopback only). Node 20.9 or later.

`npm run typecheck` checks the types. `npm test` runs the 103 tests in the 7 test files of
`tests/`: the public-file guard, the CP949 width rule, the 80x25 grid, the ANSI writer, the
command parser and the derived citation view. The BBS and the full terminal tests are not in
this repository yet (see [docs/HANDOFF.md](docs/HANDOFF.md)).
`npm run check:public` checks that no internal material is tracked or unignored.

## Folder structure

```
app/                 Next.js app router: layout, page, global styles, icon
components/          UI: App shell, TopBar, Terminal1998 (xterm.js), ModernAtlas,
                     LineageGraph (React Flow), LineageList (narrow screens),
                     CompanyPanel, ArchivistPanel, Microfilm
lib/archive/         Loads data/groups/daewoo.json, resolves citations to sources, archive
                     repository and summaries (ported in spec 05 group 2; no screen uses them yet)
lib/mock/            Mockup-only logic: per-year lineage state, prepared archivist answers
lib/terminal/        Command engine (HELP, LIST, TRACE, EVENT, READ, ASK, GAPS, ...) -> ANSI text;
                     80x25 grid, ANSI writer, parser and format helpers (spec 05 group 1, tests only)
lib/lineage, lib/text, lib/sources, lib/types.ts   Shared helpers and data types
data/README.md       Rights notice for the article titles and excerpts in data/
data/groups/         daewoo.json: 56 sources, 18 companies, 62 events, 21 gaps
data/notes/          daewoo-source-ledger.md: every article ID, corrections, open items
data/verification/   atlas-groups.json: ATLAS group IDs read from en.sedaily.com (read-only)
scripts/             check-public-files.mjs (npm run check:public)
scripts/research/    Article fetch and cache-search tools used to verify sources
tests/               Vitest tests (public-file guard, terminal text layer, citation view)
docs/                DEVLOG.md, HANDOFF.md, KIRO_USAGE.md, mockup/ (notes and screenshots)
.kiro/               Kiro specs (01 terminal, 02 lineage graph, 03 AI archivist,
                     04 research ingest, 05 teammate port),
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
Chinese, property-based tests for the graph, validator and BBS, hook runs that have been seen,
live ATLAS integration, deployment.

Mockup notes and the real-versus-temporary data list: [docs/mockup/README.md](docs/mockup/README.md).
Screenshots: [docs/mockup/screens/](docs/mockup/screens/).

## License

- Code: MIT (see LICENSE). Copyright (c) 2026 Seoul Economic Daily.
- Article titles and the excerpts in `data/` (Seoul Economic Daily articles and official
  records only) belong to their publishers. The MIT License does not apply to them. See [data/README.md](data/README.md).
