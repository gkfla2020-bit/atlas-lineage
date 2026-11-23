# Development log: what the specs, steering and hooks caught

This log feeds the Devpost write-up ("how spec-driven development reduced errors compared
with vibe coding"). Each entry names the rule that caught the problem and what would have
shipped without it.

## 2026-11-20

### 1. Search results pointed to dead articles
- **What happened:** two en.sedaily.com URLs returned by a web search (a GM Korea article
  dated 2026-01-01 and a Doosan article dated 2025-12-17) answered HTTP 404 when fetched.
- **Caught by:** `journalism-grounding.md` rule 2 ("never cite a URL that has not been
  fetched") and the planned `verify:sources` gate.
- **Without it:** the Doosan article was the only source found for "Doosan Infracore (now HD
  Hyundai Infracore)". A vibe-coded data file would have shipped a broken citation.

### 2. The archive search page asks for a human
- **What happened:** www.sedaily.com search shows an anti-automation confirmation page.
- **Decision:** not bypassed. Contemporary 1999–2005 clippings are recorded as
  `contemporary-source` gaps with Korean search hints for a person to run.

### 3. "Founder" is not what the sources say
- **What happened:** the directive's sample data sets `founder: Kim Woo-choong`. Every
  verified article calls him "the late Daewoo Group Chairman" or "former Chairman".
- **Caught by:** grounding rule 4 (person roles follow the source).
- **Result:** `founder` stays empty (gap); `chairman` is recorded with evidence.

### 4. The obvious successor that no source states
- **What happened:** Daewoo Motor → GM Korea is common knowledge, and ATLAS has a `gm-korea`
  group page, but no Seoul Economic Daily article fetched today states the link.
- **Caught by:** grounding rule 3 ("never infer a successor from general knowledge").
- **Result:** Daewoo Motor's successor is a gap; the graph shows no edge; the archivist says
  the successor is not verified yet.

### 5. Excerpt limit
- **What happened:** the best sentence in the KDB article is 31 words.
- **Caught by:** the 30-word excerpt rule (validator code `EXCERPT_LENGTH`).
- **Result:** a verbatim 29-word substring is stored instead.

### 6. One article, three addresses
- **What happened:** the FTC/Hanwha Ocean article is served under `/politics/`, `/culture/`,
  `/news/` and `/finance/` paths.
- **Result:** the archive stores the fetched URL; the verifier records the canonical link.

### 7. Slider range
- **What happened:** the directive's 1998–2024 range would hide the verified August 2026
  standalone-forfeiture law.
- **Result:** the range is 1998–2026 (spec 02, decision "year range").

## 2026-11-23: product owner decisions

- **Entry:** submitted by Seoul Economic Daily (Organization), approved by the company's CEO.
  README states "Submitted by Seoul Economic Daily (Organization)".
- **Research ingest, D1 = option A:** nothing from the 2026-11-22 deep research is written to
  `data/` until cross-review verdicts arrive. The ingest's check mode only previews what
  would load.
- **Fact sources widened:** Seoul Economic Daily articles, articles by news outlets listed in
  BigKinds, and official records of the KFTC, DART, the courts and the Official Gazette.
  Listing is decided by the outlet that wrote the story, not by the URL, and confirmed by a
  person; until then it is "확인 필요". Other media stay date cross-checks and search hints.
  Changed in `journalism-grounding.md`, `research-data.md`, `product.md`, spec 02
  (requirements 4.1, 6.1; design), spec 03, spec 04, the `validate-lineage-json` hook text,
  the source ledger and README. Under the old rule the research could support at most 2
  distinct facts.
- **Gate condition (a) changed:** a research source counts only when its opening check found
  the excerpt verbatim ("일치"). "열림" alone and the researcher's `verified_opened` alone no
  longer count. Excerpts over 125 characters were judged by a tool, so a person re-opens the
  original before one is used in the demo. Affects every research row; preview counts are in
  spec 04 requirements.
- **Excerpt limits aligned:** `journalism-grounding.md` said 30 words while the source ledger
  and spec 02 design said 200 characters. Now: other outlets' articles, title and body
  within 200 characters, never translated (English screens show our own summary with the
  publisher, date, title and link); Seoul Economic Daily articles and official records, 200
  characters in Korean or 30 words in English.
- **Data license:** code is MIT; article titles and excerpts in `data/` (Seoul Economic
  Daily's included) belong to their publishers and are not MIT (README, `data/README.md`).
  LICENSE is unchanged so GitHub keeps recognising it as MIT.
- **Official records widened:** disclosures, public notices, judgments and resolutions that
  the Korea Exchange (KRX KIND) or a government agency publishes as required by law count as
  official records; press releases and promotional material of companies and public
  institutions do not, and neither does a filing copied to a company's own website. The
  outlet confirmation table (kept outside the repository) marks each such source 인정 or
  불인정 under this rule: 9 KRX KIND filings accepted, 9 other official sources not. Preview
  after this change: of 135 high/medium research events, 6 are supported now, 50 wait for an
  outlet's listing, 75 need the original re-opened and 4 need a BigKinds search.
- **Other outlets' excerpts:** none is written with `--write` until the product owner
  confirms the rights to publish them in the public repository; until then check mode only
  (spec 04 requirement 7.7).
- **MCP server:** `lineage-archive` in `.kiro/settings/mcp.json` has no implementation yet.
  Spec 05 starts after spec 04's tasks are approved. If it is not built by 2026-11-30, the
  entry is removed from `mcp.json` before submission.
- **History rewritten before the repository goes public:** the internal handoff note
  (`docs/HANDOFF_20261122.md`) was removed from every commit and `docs/HANDOFF_*.md` is now
  ignored; old versions of README, the source ledger and `daewoo.json` each lost one
  internal sentence; commit e-mails changed to the GitHub noreply address. Names, dates,
  messages and all other files are unchanged (checked commit by commit). Every commit ID
  changed.
- **Repository:** `seunghow/atlas-lineage` on GitHub. The product owner adds the remote and
  pushes.

## License text provenance
`LICENSE` body copied from the SPDX License List data repository
(`https://raw.githubusercontent.com/spdx/license-list-data/main/text/MIT.txt`, fetched
2026-11-20, 1,078 bytes, SHA-256 `b05785f9f18e6716bab63424b11454513b9943a222595b70411009202fc592b5`).
Only the copyright line was edited: `Copyright (c) 2026 Seoul Economic Daily` (set on
2026-11-20 on the product owner's side). The LICENSE copyright holder must be confirmed by
the user one final time before the public repository is created.
2026-11-23: confirmed together with the organization entry; the holder stays
"Seoul Economic Daily".
