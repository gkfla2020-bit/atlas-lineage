# ATLAS Lineage: a revival map of a dead group

Daewoo was declared dead in 1999. ATLAS Lineage shows where each of its 18 recorded pieces is today,
every step cited from the Seoul Economic Daily article of the time, and the five it cannot trace left
blank instead of guessed. It is a Kiroween 2026 entry (Resurrection category). Version 1 covers the
Daewoo Group only. Built at Seoul Economic Daily, founded in 1960.

**Status (2026-11-30): working prototype.** `npm run verify` passes (243 tests).

| Screen | What it does |
|---|---|
| Question card | "Who owns Daewoo's old shipyard today?" answered step by step, each step with its article |
| 1998 terminal | A real 80x25 character grid (CP949 widths) that dials in (`ATZ`, `ATDT 1998`, `CONNECT 2400`). Commands on real data: `TRACE`, `WHOIS`, `LINEAGE`, `SOURCE`, `STORY 1998/1999/2000`, `GO US`, `TO 2026`, `ASK`. The same session runs over SSH and telnet |
| Signal view | One line (the Daewoo signal) splits into 18 lines and disperses by 2023; the names are not revealed here, the 2026 arrival does that |
| 2026 arrival | A quiet opening, then one screen with all 18 pieces: a thin numeral (8 are still here), a fan that forks from one point into the four states and the pieces, a lifespan bar per piece (owner changes as rings, splits as forks), today's name, and the empty seats where the archive has no record. A row opens to its dated events with the article behind each. A 1998-to-2026 playback sweeps the chart. One layer down: the graph, the source ledger, the gaps and Ask |
| Ask the archive | Answers about any of the 18 companies, a year or a date. **No outside knowledge**: it finds the company in the question and strings together the archive's own sentences, each with its source article. A language model (Amazon Bedrock, called from a serverless function, off unless configured) may word the answer, but only from those sentences: a citation check drops any sentence without a source or with a number the records do not contain, and then the archive's own sentences are shown. The terminal `ASK` uses the rules only. If the records do not cover it (a gap, a price, a prediction) it says so and why. A 12-question evaluation set runs as a test |

Also: ten U.S. companies (five that thrived, five that went through Chapter 11) traced from SEC EDGAR filings
(37 quotes matched against the filing text), a Kiro MCP server (`lineage-archive`, read-only, public data only),
English and Korean.

## What is new, what already existed, what data is used
| | |
|---|---|
| **New in this repository** | All code and data here were created in this repository (first commit 2026-11-20): the terminal engine and its SSH/telnet server, the story, signal and 2026 screens, Ask the archive, the Daewoo data file and its source ledger, the U.S. corpus, tests, and the Kiro specs, steering, hooks and MCP server |
| **Existing service (Seoul Economic Daily ATLAS, en.sedaily.com/atlas)** | Used only in two ways: the 102 public group IDs were read once, read-only, into `data/verification/atlas-groups.json`, and some company records link out to the ATLAS group page. Lineage is an independent work and does not call ATLAS at run time |
| **Data used** | Seoul Economic Daily articles (publisher, reporter, input date and link are always shown; excerpts at most 200 characters), SEC EDGAR filings for the U.S. comparison, and date cross-check records from other publishers (labelled as not being Seoul Economic Daily sources). Details: [data/notes/daewoo-source-ledger.md](data/notes/daewoo-source-ledger.md) |

See [docs/DEVLOG.md](docs/DEVLOG.md), [docs/kiro/README.md](docs/kiro/README.md) (how Kiro specs, steering, hooks and MCP shaped the project; it also records where Claude Code was used instead) and [docs/source-access-check.md](docs/source-access-check.md). Design decisions with before/after images: [docs/design](docs/design).

## Working URL
https://d2bj9wyw7f27vv.cloudfront.net/ (static site on S3 + CloudFront; the SSH and telnet terminal is separate and local). The name is temporary: a company domain can be pointed at the same distribution later (docs/DEPLOY.md).

## Run it locally

```
npm install
npm run dev
```

Open http://127.0.0.1:3998 (the dev server binds to loopback only). Node 20.9 or later.

`npm run build:static` builds a plain static site (`site/`) for S3 + CloudFront; see [docs/DEPLOY.md](docs/DEPLOY.md).

`npm test` runs the tests and `npm run typecheck` checks the types. `npm run verify` runs the
same checks as CI. Branch names and the PR flow: [docs/BRANCHING.md](docs/BRANCHING.md).

## Folder structure

```
app/                 Next.js app router: layout, page, global styles, icon
components/          App shell, TopBar, Terminal1998 (own 80x25 canvas), CaseStory (question card),
                     SignalStory, Dashboard2026 + dash/ (LineageFlow graph, EventStrip, InspectorPanel),
                     ArchivistPanel (Ask), Microfilm
lib/archive/         Loads data/groups/daewoo.json and resolves citations to sources
lib/archivist/       Ask the archive: rule-based composer (company, year, date -> cited sentences)
lib/story/           Shared signal model: states live / last / ended / gap
lib/graph/           Graph layout and the evidence inspector model
lib/terminal/        Command engine (HELP, TRACE, WHOIS, LINEAGE, STORY, ASK, ...) -> ANSI text
lib/mock, lineage, text, sources, types.ts   Shared helpers and data types
server/bbs/          SSH and telnet servers sharing the terminal engine
data/groups/         daewoo.json: 56 sources, 18 affiliates, 62 events, 21 gaps
data/global/         U.S. comparison corpus (SEC filings)
data/notes/          daewoo-source-ledger.md: every article ID, corrections, open items
data/verification/   atlas-groups.json: ATLAS group IDs read from en.sedaily.com (read-only)
scripts/, tools/     Validation, source-research and capture tools
tests/               Vitest: terminal, BBS transports, graph, story model, archivist evaluation set, data
docs/                DEVLOG, BRANCHING, design/ (decisions with images), worklog/, kiro/
.kiro/               Kiro specs (01 terminal, 02 lineage graph, 03 AI archivist, 04 continuity),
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

## History
The repository started as a mockup on 2026-11-20 (terminal, lineage graph, a demo archivist with five prepared answers). Notes on what was mock and what was real: [docs/mockup/README.md](docs/mockup/README.md). Not included: Bedrock or any live language model, Japanese and Chinese, live ATLAS integration, deployment.

## License

MIT (see LICENSE). Copyright holder: Seoul Economic Daily (product owner's decision,
2026-11-23).

## Open decisions

- Who reviews the content of the research events: not assigned yet (reviewed 0).
- Whether judges can dial in to the BBS over the internet: agenda item
  [#1](https://github.com/gkfla2020-bit/atlas-lineage/issues/1). Until then it stays on loopback.
