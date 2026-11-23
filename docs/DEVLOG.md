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

## License text provenance
`LICENSE` body copied from the SPDX License List data repository
(`https://raw.githubusercontent.com/spdx/license-list-data/main/text/MIT.txt`, fetched
2026-11-20, 1,078 bytes, SHA-256 `b05785f9f18e6716bab63424b11454513b9943a222595b70411009202fc592b5`).
Only the copyright line was edited: `Copyright (c) 2026 Seoul Economic Daily` (set on
2026-11-20 on the product owner's side). The LICENSE copyright holder must be confirmed by
the user one final time before the public repository is created.

## 2026-11-23 — Step 1: the terminal engine

- Merged the 2026-11-20 handoff mockup history into this repository (merge commit; the four
  handoff commits are preserved). Local commits only; nothing was pushed.
- LICENSE: the handoff file says `Seoul Economic Daily`; the copy first committed to GitHub
  named an individual. The handoff text is kept for now. **The holder still needs a decision.**
- Replaced xterm.js with our own 80×25 grid drawn on canvas. Width follows CP949: ASCII 1
  cell, CP949 two-byte glyph 2 cells, anything else `?`. Node's `euc-kr` decoder is strict
  EUC-KR (it cannot decode the UHC extension, e.g. 똠), so the table adds the 11,172 modern
  Hangul syllables by range and decodes only the KS X 1001 area.
- Main commands: HELP, TRACE 37/41, WHOIS, LINEAGE, SOURCE, TO 2026. Mockup commands remain
  as auxiliary commands. `TRACE <n>` now means "a group with n affiliates"; the old company
  number moved to `LINEAGE #n`.
- Roster basis: KFTC designation of 1998-04-15 (posted 04-16), 37 companies. "41" is kept
  only as a note and a gap (`gap-roster-41`). Row numbers follow the research record and have
  not been checked against the order of the KFTC posting.
- Private research data: imported to a folder outside the repo. Measured counts (A5 module
  excluded as outside the Daewoo lineage): 135 events, 130 with an opened source,
  5 unverified, **0 content-reviewed**. 158 sources, 55 with an excerpt ≤ 200 characters.
- Source-site robots/terms check: `docs/source-access-check.md`. Page hashes stay
  `수집 승인 대기` until re-collection is approved.
- Modem dial scene shortened to under one second (400 ms + 250 ms) and any key skips it, so
  it does not read as a loading indicator.

## 2026-11-23 — first push (prototype)

- Pushed on the user's instruction. Handoff commit authors are kept as they are: commit
  history is the evidence for each member's role (team guidance of 2026-11-23).
- LICENSE copyright line set back to `Halim Jung`, the holder already public on GitHub, so the
  push does not change it. The final holder is still open (Kiroween requires the entrant to
  own the submission).
- Hook scripts added so the committed hooks run: `scripts/check-gitignore.mjs`,
  `scripts/hooks/guard-gitignore.mjs` (blocks a `.gitignore` edit that would hide `/.kiro`),
  `scripts/check-i18n.ts` (en/ko parity of every localized field). The MCP server script in
  `.kiro/settings/mcp.json` (`scripts/mcp/lineage-mcp.ts`) is not written yet.

## 2026-11-23 — Step 2: dial-up identity, US comparison, 2026 dashboard

- **Terminal.** Output now goes through a queue and streams at 2400 bps (240 chars/s). Handshake
  `ATZ / OK / ATDT 1998 / CONNECT 2400`. [2400 BPS | FAST] toggle and F2, remembered in
  localStorage; first visit is 2400. Measured: handshake to main menu 2.1 s, menu streaming 4.4 s
  at 2400; F2 flushes in 6 ms; FAST reload boots in 0.4 s.
- **Navigation.** Numbered main menu on connect, `GO <code>`/`GO <n>`, bare numbers select list
  items, [N]/[P]/[Q] pager (23 content lines per page). The pager prompt is erased on N/P/Q.
- **KS C 5601 checks.** Streaming 1, 2, 3, 5 or 7 characters at a time gives the same screen and
  attributes as FAST output; no orphaned wide-glyph halves after paging or at column 79.
- **US corpus (approved 2026-11-23).** `tools/collect-sec.ts` (declared UA, ≤1 req/s, filings cached
  in `.cache/sec/` only). 10 companies, 34 events, 37 sources; all 37 quotes found verbatim in
  the filing text; 9 counterparty names found in the cited filings. Facts that differ from the
  approved list or need a note:
  - Walmart's fiscal year ends 31 January; the report covering calendar 1998 is for FY ended
    1999-01-31 (filed 1999-04-19).
  - Blockbuster had no 1998 10-K (listed 1999). Baseline = Viacom FY1998 10-K405 ("operates and
    franchises BLOCKBUSTER VIDEO stores"), counted as one owner change; 2004 split-off is the second.
  - Berkshire Hathaway: CIK 0001067983 was "NBH INC" until 1999-01-05 and filed the FY1998 10-K;
    the old Berkshire is CIK 0000109694 (now OBH LLC).
  - Apple's FY1998 annual report is a 10-K405 (filed 1998-12-23).
  - Kodak emerged from Chapter 11 on 2013-09-03 as the same legal entity, so its fate is
    "survived" even though it sits in the failed cohort; its imaging businesses went to KPP.
  - Gaps kept blank: Enron and Blockbuster final dissolution dates; whether WorldCom equity moved
    to creditors at its 2004 emergence (not counted as an owner change).
- **2026 dashboard.** Replaces the light mockup. Graph built by `lib/graph/build.ts`
  (128 nodes, 123 edges for both countries; builds in well under 50 ms). Path highlight zooms to
  the selected lineage. Private research events appear only in the local inspector, never in the graph.
- **Morph.** `TO 2026` → glyphs fly to node positions, curtain lifts, overlay gone at 3.1 s.
  Measured from Enter to a working click on the dashboard: max 3.62 s over 5 runs (FAST and
  2400 mixed, dev server); any key skips (0.66 s).
- **Bug found by a test:** the Blockbuster and Kodak Chapter 11 quotes first stopped before the
  words "voluntary petitions"; they were lengthened (still ≤ 200 chars) so the quote proves the filing.

## 2026-11-23 (evening) — remaining items

- **US gaps.** WorldCom: the FY2003 10-K (filed 2004-04-29) states the old WorldCom/MCI group stock
  was cancelled on emergence and about 296 million new MCI shares went to debt holders, so the 2004
  emergence now counts as an owner change (2 in total). Blockbuster: the 2011 10-K says the case
  "will be converted to a liquidation under Chapter 7" and the corporate existence terminated; no
  later filing confirms it, so that stays a gap. Enron: no filing records the final dissolution;
  EDGAR's last Enron filing is 2005-11-29. 40 sources, all quotes matched.
- **Real dial-in.** `server/bbs/`: SSH on 1998 (ssh2, guest, no password) and telnet on 2323
  (IAC/NAWS), loopback by default, 32 sessions, 10-minute idle, 4 KB/s input. Both run the same
  `TerminalSession`; `lib/terminal/vt.ts` sends only changed cells. CP949 full-width symbols whose
  Unicode width is ambiguous (`·`) are written so both 1-cell and 2-cell terminals line up; a
  parity test caught the first version leaving an old character behind. Checked with macOS
  `ssh` and `nc`; `ssh ... 'ls /'` is refused.
- **MCP.** `scripts/mcp/lineage-mcp.ts` implements the server `.kiro/settings/mcp.json` pointed at,
  with the official SDK. Public data only: MCP output enters an agent's context, and the research
  notes must not leave the private folder.
- **Graph overview.** Below 0.72 zoom the graph switches to an overview: steps become dots and the
  company and 2026 names are scaled to about 12 px on screen.
- **Review ledger.** `npm run review -- pending|show|add|summary` records a teammate's verdict
  (approve / fix / reject, reviewer, time, note) in `<ATLAS_PRIVATE_DIR>/data/reviews.json`. The
  tool never decides; no verdicts have been recorded yet (reviewed 0).
## 2026-11-23 (night) — WHOIS year-by-year flow, LICENSE, open decisions
- **WHOIS flow.** The user pointed out that WHOIS should show the company's history, not only its
  2026 state. WHOIS now keeps the company information and adds "연도별 흐름 / YEAR BY YEAR
  1998 -> 2026": one line per recorded step in date order, tagged [법인]/[사업], ending with the
  2026 line. `*손바뀜` comes from `affiliateSteps()` in `lib/archive/summary.ts`, the same function
  the summary count uses, and a test checks the marks equal the count for every company. Steps
  without an opened source show `미확인`; human review verdicts show when they exist. Branches show
  where each business is in 2026, or the last verified name and date. LINEAGE is unchanged.
- **Bug found while testing.** Over SSH/telnet, a command that arrived in one packet while a page
  was open lost every letter but the first (`BYE` became `B`). The longer WHOIS made the live BBS
  test hit it. Fixed in `server/bbs/connection.ts`; a regression test fails without the fix.
- **LICENSE.** Copyright holder set to `Seoul Economic Daily` (user decision). The Kiroween rules
  say a submission must be solely owned by the entrant; an organization enters through an
  authorized representative (https://kiroween.devpost.com/rules, "Submission ownership").
- **Open decisions.** Reviewer of the research events: not assigned yet. Judge access to the BBS:
  agenda issue #1.
