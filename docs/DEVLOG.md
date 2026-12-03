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
  characters in Korean or 30 words in English. (The other-outlet half is superseded by the
  08:55 decision below: other outlets carry no excerpt.)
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
  (spec 04 requirement 7.7). (Superseded by the 08:55 decision below: no excerpt is written
  at all and the rights gate is removed.)
- **Other outlets carry no excerpt (08:55):** an article by any outlet other than Seoul
  Economic Daily (a Yonhap story carried on sedaily.com included) appears in the repository
  and on screens as publisher, date, title, link and our own sentence (`wireSummary`). The
  verbatim excerpt for the match check stays in the private research folder, linked by
  record id and source id (for research rows, the research source row id). The BigKinds
  terms check is no longer a condition for writing; outlet listing, "일치"-only checks and the
  125-character re-open rule stay. Why: the product owner decided it, and it removes the need to settle the
  rights to other outlets' excerpts before anything is written. Affected IDs: `sed-10444915` (15 citations in
  `evt-1998-ssangyong`, `evt-1999-08-26-workout`, `evt-1999-09-06-bank-management`,
  `evt-2000-04-ssangyong-separated`, `evt-2001-08-23-dsme-exit`, `evt-2001-11-machinery-exit`,
  `evt-2002-electronics-split`, `evt-2002-daewoo-telecom`, `evt-2002-11-motor-sales-exit`,
  `evt-2003-12-enc-intl-exit`, `evt-2004-10-saic`, `evt-2005-04-orion`,
  `evt-2005-06-13-kdb-securities`, `evt-2005-06-13-hyundai-card`,
  `evt-2005-06-13-liquidation`); `sed-10162736` and `sed-10472690` already carried only our
  sentence; three Yonhap quotes in `crossChecks` notes of `evt-1999-kdb-dsme`,
  `evt-2000-06-27-heavy-split` and `evt-2001-08-23-dsme-exit` were replaced by our own words.
  Changed: steering, specs 02, 03 and 04 (spec 04 awaits re-approval), data, ledger, READMEs,
  and the label of a summary-only citation in the microfilm viewer and terminal `READ`
  ("Excerpt being verified" became "Archive summary", because no excerpt will follow).
  Old git history keeps the excerpts; there is no history rewrite.
- **08:55 decision approved (evening):** the product owner approved the application of the
  08:55 decision, re-approved spec 04 requirements and design and approved its tasks on
  2026-11-23. A person still compares the 15 Yonhap summary sentences with the private
  excerpts before the demo.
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

## 2026-11-23 (night, rebased on `main` a78df27) — 1998 time machine TUI

- **What it is.** `TUI 1998` (chips bar, HELP, or `TUI <year>`) opens a second 1998 screen on the
  same 80×25 grid: a six-step year bar (`[1998]---[1999]---[2000]---[2005]---[2023]---[2026]`,
  clickable, `←`/`→`), the year-linked clock (`1998-11-23` … `2026-11-23`, same month-day as
  today), and the year's survival counter (`41 계열사` / `워크아웃 12` / `분할 5 · 해체` /
  `청산 2 · 추징 23조` / `승계 9 · GAP 1` / `청산·승계·GAP`).
- **Two panes.** Left: the year's split structure as a tree with a `░▒▓█` water channel per branch;
  `Enter` (or entering a year) lets the water flow, `prefers-reduced-motion` fills it at once.
  Unverified segments are `[GAP]` dotted nodes and open the audit modal on click. Right: the
  three layers `[1] 사건/현황`, `[2] 숨은 돈·지분·행위자`, `[3] 2026 파장 & GAP`.
- **Bottom.** The Seoul Economic Daily box shows the primary article for the selected branch
  (title, verbatim excerpt, doc id) and the shortcut bar `F1 · F3 · Enter · P · S · Space · Esc`
  works by key and by mouse (cell hotspots are back for this screen only; the rest of the terminal
  keeps the numbered menu).
- **Retro details.** Web Audio cues (key click / year beep / modem) off by default with `[S]`;
  a dot-printer modal (`[P]`) prints the archive report line by line and saves it as `.txt`;
  CRT texture at 3.5 % scanlines with a 0.08 s afterglow on year changes; 1998–2000 use the
  period names (`대우중공업㈜`, `조선해양부문`), 2005 the interim name, 2023–2026 today's
  (`한화오션`). Everything else (`TRACE`, `WHOIS`, `LINEAGE`, `SOURCE`, `GO`, `TO 2026`, paging,
  2400 bps, SSH/telnet) is untouched.
- **Grounding.** Every fact in a branch comes from `data/groups/daewoo.json`; each `[2]`/`[3]` line
  carries the article ids that prove it and `tests/timemachine/model.test.ts` fails if an id is
  not in the archive, or if a branch has no source. Gaps are shown as gaps, never filled in.
- **Compatibility.** `lib/text/cp949.ts` gains the four shading blocks `░▒▓█` (only `▒` exists in
  KS C 5601; the other three are screen-only, 2 cells wide, and `toCp949Wire()` maps them to `▒`
  for the SSH/telnet byte path). Box-drawing characters are drawn at 100 % cell width so the
  1998 괘선 frame is continuous. `Effect` moved to `lib/terminal/effects.ts` so the TUI can add
  sound/flash/download effects without a circular import.
- **Verified.** 259 tests pass (37 of them new: model, screen geometry, keys, session), and a
  headless-Chrome pass checks the six snapshots, water animation, GAP modal, printer download,
  sound toggle, help/WHOIS/reader modals, KO/EN, reduced motion and a clean console
  (`/workspace/work/atlas-lineage-tui-v2-verify/shots/`).
- The old `lib/terminal/pccomm.ts` screens were superseded by the upstream `navigation.ts` while
  this branch was in review, so the conflict was resolved in favour of `main` and this feature was
  rebuilt on top of the queue/pager session instead of the older screen layer.

## 2026-11-24

### 5. A gate that was declared but never written
- **What happened:** `package.json` listed `verify:sources`, `tasks.md` 2.4 was open, and
  `journalism-grounding.md` promised that `npm test` fails when a cited URL has no passing
  record — but `scripts/verify-sources.ts` did not exist, `data/verification/sources.json` was
  never written, and no test looked at either. `verified: true` in the data meant "someone
  opened the page", nothing more.
- **Caught by:** the 2026-11-24 source audit, which had to run its verifier outside the repo.
- **Fix:** `scripts/verify-sources.ts` now opens every cited URL (daewoo articles and stock
  notices, SEC filings), compares title, publication date and excerpt, checks
  `quote_hash = sha256(NFC(quote))`, and writes `data/verification/sources.json`. It exits 1 on
  the first mismatch; the 2026-11-24 run is 83/83 daewoo and 40/40 SEC. `runs/` of the SEC
  documents are recorded as warnings (`source-hash-changed`), not failures, because EDGAR
  re-serves the same accession with different bytes over time. The steering line was corrected:
  `npm test` stays offline, the gate is `verify:sources`.
- **Also caught:** the steering claimed a URL-record test that did not exist, so the doc was
  fixed rather than left flattering the build.

### 6. A date the sources never gave
- **What happened:** `evt-2001-08-23-dsme-exit` was dated 2001-08-23 while its only cited
  article (sed-10444915) says "2002년 8월". Two errors in one row: the quote contradicted the
  date, and no Seoul Economic Daily page gives the day.
- **Caught by:** grounding rule 4 ("a source that says 'in 2021' gives 2021").
- **Fix:** the event is dated `2001`, cites sed-13491045 ("2001년 워크아웃 졸업 이후 21년 만"),
  and keeps the FSS/Yonhap cross-checks as cross-checks only. The same rule moved the 2013
  Dongbu acquisition to year precision, because its day came from two Seoul Economic Daily
  stories on Naver News (allowed domain violation) and no www.sedaily.com page states the day.

### 7. Event types that could drift apart
- **What happened:** the Korean corpus used 38 hyphen-case types and the US corpus 10
  snake_case ones, with three names in common. Colour and legend had nothing stable to key on.
- **Fix:** `data/schema/event-types.json` fixes nine axes (ownership, restructuring, split,
  liquidation, rename, merger, state, legal, other) and keeps the original string as the
  subtype. `scripts/validate-data.ts` fails on any type that is not in the table, so the two
  corpora cannot drift again.
## 2026-11-24: product owner statement

- **Kiro Crew:** the commits in this repository were made in Kiro Crew work windows (the
  product owner's statement, 2026-11-24).
- **Spec 05 (teammate port) approved, port not started:** the product owner approved
  `.kiro/specs/05-teammate-port/` (requirements, design, tasks) on 2026-11-24. No file from the
  teammate repository has entered this repository. Answers: canvas renderer adopted (open
  question 1), with `tech.md`, `product.md` and spec 01 D1 and D2 amended only when task group
  7 runs; the teammate's consent confirmed (14); defaults accepted for the other questions,
  except that the BBS numbers (5) are confirmed at task 5.11 and the new `meta.editor` text
  (15) at task 10.1. Also confirmed: the 2400 bps start supersedes spec 01 requirement 8 and
  the `BAUD` command; the dashboard, graph and morph go to a later spec (10). Task 0.4 ticked.

## 2026-11-24: spec 05 port, step 0

- **Baseline run:** at HEAD `84393e6`, 2026-11-24 08:53 to 08:55 KST, Node v22.17.1, npm
  11.4.2, made in a separate Kiro Crew work window, not the one that wrote the tests. Nothing
  was fixed or installed first. `npm test`: exit 0, 1 test file and 32 tests passed, 19.47 s.
  `npm run check:public` without `ATLAS_RESEARCH_DIR`: exit 0, 84 files checked, ok (private
  list skipped). With `ATLAS_RESEARCH_DIR` set: exit 0, 84 files checked, ok; the private
  pattern list did not exist at that moment, so it was skipped. `npm run typecheck`: exit 0.
  `npm run validate:data`: exit 1, `scripts/validate-data.ts` does not exist yet (expected
  until the port).
- **Hook observation (spec 04 requirement 11.2, the two `public-file-guard` entries only):**
  2026-11-24 about 08:57 KST, in a Kiro Crew dashboard session whose workspace root was the
  repository root. A throwaway `*.jsonl` file at the repository root was created and then
  changed with the file-writing tool. PostFileCreate: did not fire, no hook output reached the
  session. PostFileSave: did not fire, no hook output reached the session. The same command
  run by hand (`npm run --silent check:public`) exited 1 and listed the probe file, so the
  command works. Kiro's documentation lists the file triggers for the IDE and CLI V3, and the
  Kiro Crew documentation says its file triggers never fire, so the entries are expected to
  fire in the IDE or CLI, not in a Crew session. That is an inference; it has not been tried
  there. The probe was deleted and the working tree stayed clean.
- **Correction:** open question 14 (the teammate's consent) is awaiting confirmation, not
  confirmed as the approval entry above says. The teammate's reply will be recorded here;
  nothing is pushed before then.
- **Open question 10:** answered by the product owner (2026-11-24): default accepted. The
  dashboard, graph and morph are ported in the next spec (spec 07; spec 06 stays
  deployment), started as soon as this spec's port is done, target 2026-11-28.
- **Small fixes:** spec 05 `design.md` and `tasks.md` no longer call their sibling files
  drafts; `README.md` and `docs/KIRO_USAGE.md` now say that `tests/` exists (32 tests in one
  file, the public-file guard's); spec 04 requirement 10.1 says the check also reads file
  contents. Task 0.5 added to spec 05 (record the teammate's consent and affiliation).
- **Hook observation in Kiro CLI (spec 04 requirement 11.2, the two `public-file-guard`
  entries only):** 2026-11-24 about 11:04 KST, Kiro CLI 3.1.0, Kiro CLI session at the
  repository root (one non-interactive V3 run, workspace trusted for that launch only, only
  the file-writing tool trusted). The agent created a throwaway `*.jsonl` file at the
  repository root and then overwrote it; both writes completed. PostFileCreate: not observed
  firing, the run's output holds no hook line and no `check:public` finding. PostFileSave:
  not observed firing, same evidence. The same command run by hand with the probe present
  exited 1 and listed it, so a firing would have shown. This does not show that the hooks
  were loaded and silent, or not loaded at all: a non-interactive run may not print hook
  output. Requirement 11.2 stays open, and the hooks are not named in the submission text.
  The probe was deleted and the working tree stayed clean.

## 2026-11-24: spec 05 port, group 1 (text and grid)

- **Group 1 (tasks 1.1 to 1.4), 2026-11-24 about 10:58 KST:** the CP949 width table, the
  80x25 grid, the ANSI writer, the format helpers and the command parser, with the four tests
  `cp949`, `grid`, `ansi` and `parser`, are ported (no `.snap` file copied). `lib/text/width.ts`
  was merged, not overwritten: `displayWidth()` and the other width helpers keep the Unicode
  rule, so Hangul stays 2 columns and 1,840 sampled engine outputs are identical before and
  after; the CP949 rule is added as `gridCharWidth()`, and which rule the grid uses by default is
  decided in groups 3 and 7. The ported `ansi` and `parser` tests were adapted to this
  repository's engine, and a width test was added. The `grid` and `ansi` snapshots were
  regenerated by running the tests here; the product owner read and approved both before they
  were committed, with one change: a research fact in the grid test's input line was replaced by
  a neutral line. Results: `npm run typecheck` exit 0; `npm test` exit 0, 6 test files and 97
  tests passed (32 before the group); `npm run check:public` with the private list exit 0, 96
  files checked; `npm run validate:data` exit 1, `scripts/validate-data.ts` does not exist yet
  (expected until group 6, not created here).

## 2026-11-24: spec 05 port, group 2 (archive layer)

- **Group 2 (tasks 2.1 to 2.7), 2026-11-24 about 11:25 KST:** the archive types, repository and
  summary files are ported, then cut. Only the public types stay (events, source documents);
  the private archive, roster and review types, the importer report and the code that read them
  are deleted. Every import of the US corpus, the US summary and the ticker and CIK lookup is
  cut, and `git grep` finds no `data/global/` text outside the specs and docs. A company's
  `country` stays as `'KR'` because the ported menus pass it (Requirement 8.5). The teammate's
  source-document fields that meant "page opened" (`verified`, `access`, `retrieved_*`, the
  stored quote and hashes) were not kept: `lib/archive/load.ts` gains `citationsOf()`, a derived
  view of `sourceArticle` followed by `additionalSources` with no excerpt on a wire story, and
  `verificationFor()`, which takes the verification records as an argument and says `matched`
  only for an excerpt check of "일치". With no records every source is `none`. Property test P4
  (`tests/properties/citations.test.ts`) passes and fails when the wire-story guard is removed.
  `data/groups/daewoo.json` is byte-identical to before the group. Results: `npm run typecheck`
  exit 0; `npm test` exit 0, 7 test files and 103 tests passed (97 before); `npm run
  check:public` with the private list exit 0; `git diff --check` exit 0; `npm run validate:data`
  exit 1, `scripts/validate-data.ts` does not exist yet (expected until group 6, not created
  here). The terminal files of group 3 still have to read the new shapes: `summarizeAffiliate`
  takes `(affiliate, childCount)`, and the event view has no `date_kind`, `same_as`, `origin`
  or `verified`.

## 2026-11-24: handoff to the team

- **Priority change and handoff branch (2026-11-24 11:19 KST, product owner):** the spec 05
  port stops after group 2. The local work goes to the team repository as the new branch
  `handoff/seunghow-1124`; the team's `main` is not touched. How the branch goes into `main`
  (merge, replace or cherry-pick) is the team's decision; see `docs/HANDOFF.md`. The next work
  goes to the teammates. The spec 05 status lines say so. Deadline for the merge and the switch
  to public: 2026-12-04 14:00 PT (2026-12-05 07:00 KST).
- **Review decisions approved on 2026-11-24:** (a) port `scripts/verify-sources.ts` (finding:
  the script is not on the team's `main` either, so it has to be written); (b) the date of
  `evt-2001-08-23-dsme-exit` gets day precision only if the primary print source is secured,
  otherwise year precision; (c) turn the six turning points into events (the list was not
  found in either repository); (d) replace the two Naver copies (the Dongbu main-contract and
  KAMCO-closing sources) with the Seoul Economic Daily original, DART or another primary
  source, which supersedes the port step 0 decision of 2026-11-24 to keep them; (e) put the
  nine-axis mapping table into code (the table was not found in either repository). Owners:
  merge and public switch `gkfla2020-bit`; hook check a teammate; the rest not assigned.
- **Documents:** `README.md` now states the result of the check of the team's August and
  September 2026 working material (0 strong and 0 weak matches, with the check's limits) and the
  current test count; `docs/KIRO_USAGE.md` was rewritten to be true at this branch's head, with
  a section "Team and roles" by GitHub account.
- **Checks at handoff:** 2026-11-24 12:04 to 12:05 KST, Node v22.17.1, npm 11.4.2, HEAD
  `effe472` plus the handoff changes. `npm test`: exit 0, 7 test files and 103 tests passed.
  `npm run typecheck`: exit 0. `npm run check:public` without a private list: exit 0, 101 files
  checked. With the private list: exit 0, 101 files, 4 patterns. `npm run validate:data`: exit
  1, `scripts/validate-data.ts` does not exist on this branch (expected until group 6). The
  full table is in `docs/HANDOFF.md`, section 9.

## License text provenance
`LICENSE` body copied from the SPDX License List data repository
(`https://raw.githubusercontent.com/spdx/license-list-data/main/text/MIT.txt`, fetched
2026-11-20, 1,078 bytes, SHA-256 `b05785f9f18e6716bab63424b11454513b9943a222595b70411009202fc592b5`).
Only the copyright line was edited: `Copyright (c) 2026 Seoul Economic Daily` (set on
2026-11-20 on the product owner's side). The LICENSE copyright holder must be confirmed by
the user one final time before the public repository is created.
2026-11-23: confirmed together with the organization entry; the holder stays
"Seoul Economic Daily".

## 2026-11-25: merge of `handoff/seunghow-1124` into the terminal work

- **How.** The two histories share no ancestor. `git merge --allow-unrelated-histories` on a
  separate branch, after a local backup branch and a full-history bundle. 36 files conflicted,
  as `docs/HANDOFF.md` section 3 predicted. Nothing was pushed.
- **Decisions (team lead, 2026-11-25).** (1) The handoff branch's source rules apply: another
  outlet's article carries our sentence and no excerpt. (2) Real research row IDs used as examples
  in the handoff's specs and steering were replaced with placeholders such as `A3-SRC-NNNN`.
  (3) The files that existed only on the terminal side (86) stay.
- **How the 36 were resolved.**
  - Handoff side: `.kiro/hooks/validate-lineage-json.json`, `.kiro/specs/03-grounded-ai-archivist/requirements.md`,
    `.kiro/steering/product.md`, `components/Microfilm.tsx`, `lib/mock/archivist.ts`,
    `data/groups/daewoo.json` (then `npm run migrate:sources` regenerated the terminal fields),
    `data/notes/daewoo-source-ledger.md`, `tests/terminal/grid.test.ts` and its snapshot.
  - Terminal side: `.kiro/settings/mcp.json`, spec 01 `requirements.md` and `tasks.md`, spec 02
    `tasks.md`, `vitest.config.ts`, `app/globals.css`, `app/layout.tsx`, `components/App.tsx`,
    `components/Terminal1998.tsx`, `lib/archive/archive-types.ts`, `repo.ts`, `summary.ts`,
    `lib/text/width.ts`, `tests/terminal/ansi.test.ts`, `parser.test.ts`, the ANSI snapshot and
    `package-lock.json`. In `lib/terminal/engine.ts` the handoff's one label change ("Archive
    summary (our sentence, not article text)") was carried over.
  - Combined: `.gitignore` (both sides' lines), `.kiro/steering/journalism-grounding.md` (the
    handoff's rules, plus the private-research section and a note that the terminal's
    `verified` field means "opened", not "matched"), spec 02 `design.md` and `requirements.md`
    (the handoff's rule text, the terminal side's Step 2 addendum), `lib/types.ts`,
    `lib/archive/load.ts` (plus `citationsOf` and `verificationFor`), `package.json` (both
    sides' scripts; the terminal side's packages, so no xterm), `README.md`, this file.
- **Found while merging.**
  - The handoff's `charWidth` follows the Unicode rule (`·` takes 1 column). The 80×25 grid,
    SSH and telnet need the CP949 rule (`·` takes 2), so the terminal side's `width.ts` stays,
    with the handoff's word-joiner fix. `tests/terminal/width.test.ts` was adapted.
  - The private-data guard missed two research ID types (`CON` conflict rows and `UIC` UI
    conventions); one real conflict-row ID was in the handoff's spec 04. The guard now checks
    them, with a test.
  - On macOS, `npm run check:public` did not refuse a research folder inside the repository
    when its path went through the `/var` link (`/var` points to `/private/var`, and the paths
    were compared before resolving the link). Its own test caught it. Fixed with real paths.
  - The validator now rejects an excerpt on a wire story and a wire story without our sentence
    (rules `wire-excerpt`, `wire-without-our-sentence`).
- **Banner date in tests.** Four test lines passed the text `2026-11-23` to `boot()`. They now
  pass the date computed from a fixed test clock (`FIXED_NOW` in `tests/terminal/helpers.ts`);
  one test checks that the banner shows it. No `session.test.ts` exists on either side.
- **Checks after the merge:** typecheck exit 0; `npm test` 26 files, 286 tests passed; private
  tests 7 passed; `validate:data` issues 0 (Daewoo 62 events, US 44 events and 86 sources,
  research 135/130/5, reviewed 0); `check:private`, `check:i18n`, `check:gitignore` pass;
  `check:public` reports the contact address of the SEC User-Agent in three files (left for the
  pre-publication review).

## 2026-11-25: approved review items applied (b, a, SEC)

- **Item b (DSME workout exit).** No primary print source is secured for the day, so the event and
  the transition show the year 2001 only. The day 2001-08-23 rests on date cross-checks (FSS,
  Yonhap timeline), which are not accepted sources; it is kept in the date note, the ledger and
  the gap `gap-cont-dsme-exit-2001`, which says what would restore it. The event id is unchanged.
- **Item a (`npm run verify:sources`).** Written; it never uses the network. It reads saved article
  copies (`.cache/articles/<id>.json`, the format of `scripts/research/fetch-articles.ts`, or a
  folder outside the repository given with `--cache`), checks that each excerpt is in the body
  verbatim (only whitespace collapsed and NFC applied), and compares title and input date. It
  writes only results, never excerpt text, and only with `--write`. Other outlets' sources are
  held back: their excerpts are not in the repository, so they need the private copy. On this
  machine no copies exist yet: 52 sources wait, 3 are held back, 1 has no excerpt. The first real
  run uses the copies from the handoff machine (requested), not a new download.
- **SEC filings.** Accepted as official records under `journalism-grounding.md` rule 1 (team lead,
  2026-11-25), so English quotes are limited to 30 words. Two quotes had 31. The WorldCom quote was
  shortened to 28 words of the same sentence. For Blockbuster's last annual revenue no passage of
  30 words or less holds the figure, its unit, the year and the term together, so it is now 미확인
  with the reason (the nearest sentence, "$4.1 billion in revenues during fiscal 2009", is rounded
  and names the fiscal year, not the year-end). New validator rule `quote-over-30-words` for SEC
  quotes and English Daewoo excerpts. US corpus: 44 events, 85 sources, 85/85 quotes found.
- **Waiting.** Item c (six turning points) and item e (nine-axis mapping) wait for the team review
  report; item d (the two Naver copies) waits for the original article numbers.
## 2026-11-25: team review items c and e, FSS note, commit e-mail
- **Item c (turning points).** The team review report of 2026-11-24 (문영광, checked by 우승호)
  lists six turning points in `gap-event-not-entered`. Four come from the Yonhap story
  `sed-10444915` and are now events with our own sentence only (no excerpt): 1993-03-22 global
  management, 1998-12-08 plan to cut 41 affiliates to 10, 1999-06 Samsung Motors big deal falls
  through, 1999-11 Kim Woo-choong's resignation accepted. Their wording says no more than the
  ledger rows; it has not been compared with the article text, which is not on this machine.
  They are group-level and add no transitions, so ownership changes and fates are unchanged.
  Two stay in the gap: the 1992-10 Daewoo–GM split needs a verbatim excerpt of the SED staff
  article `10097618` that states the split (the excerpts we hold do not), and the 2023 FTC
  approval needs the article the review cites, `sed-13657978` of 2023-04-27 (title and excerpt
  not on hand). Daewoo events 62 → 66.
- **Item e (axes).** `data/schema/event-types.json` codes the review's mapping table unchanged
  (six axes, status "draft"). The review asks for nine axes but its table has six rows, two of
  which name two axes each; no axis was split or added. US `acquisition`, added after the review,
  sits in ownership and is flagged. `validate:data` fails on a type outside the table
  (`event-type-unmapped`) or in two axes. Screens, counts, colours and the legend do not use the
  axes until a person confirms them.
- **FSS note.** The cross-check note on the FSS release quoted it; it is now our own sentence.
  New rule `crosscheck-quote`.
- **Commit e-mail.** The local commits after `a78df27` that carried a personal address were
  rewritten to the GitHub noreply address with `git filter-branch --env-filter` (trees, messages
  and merge parents unchanged; the handoff commits keep their hashes). Nothing pushed before has
  changed.
- **Checks:** typecheck exit 0; `npm test` 27 files, 295 tests; private tests 7; `validate:data`
  issues 0 (Daewoo 66, US 44, research 135/130/5); `check:private`, `check:i18n`,
  `check:gitignore` pass; `check:public` still reports the SEC contact address in three files
  (waiting for the team lead); `npm run build` passes.
## 2026-11-25: nine axes from the reply of 문영광
- 문영광 replied on 2026-11-25 to the open axis question: rename (a change of name only) and
  merger (several companies combined) are separate axes, and alliance (the 1998 Daewoo–GM MOU)
  comes out of the rename row; state (internal status: resignation, accounting fraud, delisting)
  and legal (decisions imposed from outside: Supreme Court, FTC, National Assembly) are separate.
  With these splits the six rows of the review become the nine axes the review asked for:
  ownership, restructuring, split, liquidation, rename, merger, alliance, state, legal.
- `data/schema/event-types.json` now holds the nine axes; each points to one of six display
  groups, which are the review's six rows. The reply proposes that screens show the groups, not
  all nine axes; screens still use neither until the axes are confirmed. Status stays "draft"
  (final check by 우승호 open). The event data is unchanged: every type moved as a whole.
- Left as it is (user, 2026-11-25): "1978 대우, 옥포조선소 인수" has the type `founding`, so it
  falls in state, although its title describes an acquisition.
## 2026-11-27: merge of `feat/1998-tui-visual-upgrade` (team review data and the 1998 time machine)
- **What came in.** The teammates' branch (based on `a78df27`, tip `c0e1be7`; it contains
  `feat/1998-timemachine-and-audit`) brings the 1998 time machine screen (`TUI 1998`,
  `components/TimemachineView.tsx`, `lib/timemachine/*`) and the data of the team review of
  2026-11-24: 87 Daewoo events, 83 sources, policy context on 19 events, all six turning points
  (the 1992-10 GM split and the 2023-04-27 FTC approval with SED excerpts), the DSME exit
  dated 2001 on SED `13491045`, the two Naver copies replaced, and the 2026 fates of eight
  affiliates.
- **Rules applied again (user, 2026-11-27: "추천대로").** The branch predates the handoff rules:
  19 Yonhap excerpts on citations and one on the `sed-10444915` source record became our own
  sentences (`wireSummary`), and the four cross-check notes that quoted the FSS release and the
  Yonhap timeline became our sentences. The removed text is kept outside the repository. Our
  four turning points of 2026-11-25 gave way to the team's six; their sentences were compared
  with the team's excerpts and two were corrected (the group "declared" global management on
  1993-03-22; the Samsung Motors talks failed "at the end of June" 1999).
- **Axes.** Our nine-axis table stays (alliance is its own axis, as in the reply of 2026-11-25);
  the ten types the branch added are placed in the same axes as there. The branch's own table
  and `lib/archive/event-types.ts` were dropped: the validator already fails on an unmapped type.
- **Source check.** Our offline `scripts/verify-sources.ts` stays. The branch's verifier opened
  every page over the network with a personal contact address in its User-Agent; its result of
  2026-11-24 (83/83 Daewoo, 40/40 SEC) is kept as `data/verification/team-check-2026-11-24.json`
  with the address removed. It holds titles, dates and hashes only.
- **Not merged.** `docs/atlas-nep-data-lineage` (a description of Seoul Economic Daily's internal
  Atlas pipeline) waits for a company check before it goes into a repository that will be public.
- **Checks:** typecheck exit 0; `npm test` 32 files, 356 tests; private tests 7 (three private
  snapshots updated for the public data change); `validate:data` issues 0 (Daewoo 87, US 44);
  `check:private`, `check:i18n`, `check:gitignore` pass; `check:public` still lists only the SEC
  contact address in three files; `npm run build` passes, no research id in `.next`.

## 2026-11-30: spec 05 task 4.3 — public-only BBS archive
- `backend/bbs/index.ts` no longer imports the private loader, reads `ATLAS_PRIVATE_DIR`, creates a combined repository or returns `privateOn`; a caller may still inject an `ArchiveRepo` for tests, and the default stays `PublicRepo` on `127.0.0.1`.
- Proof: `tests/bbs/server.test.ts` checks that the private option/imports and result field are absent. `npm run typecheck` passed; the BBS server suite passed 4/4 tests.
- Commit `ba61bc7` records the adaptation. The product owner instructed work to continue despite two pre-existing `check:public` findings in `scripts/deploy/back-setup.sh`; this task did not edit that file, and it is byte-identical to `origin/main`.

## 2026-11-30: spec 05 task 5.2 — in-memory BBS admission table
- Added `backend/bbs/limits.ts` with the proposed product-owner defaults, IPv4 and IPv6-/64 address keys, global and per-key concurrency limits, a sliding one-minute admission window, idempotent release, bounded inactive-entry eviction, and numeric-only statistics. The module has no logging or file writes.
- Proof: `tests/bbs/limits.test.ts` covers address normalization, concurrent caps, the sliding minute, expiry, fixed table size, numeric-only stats and the fixed refusal line. `npm run typecheck` passed; the limits suite passed 6/6 tests.
- `npm run check:public` still reports only the same two pre-existing findings in `scripts/deploy/back-setup.sh`; no allowed file in task 5.2 can change them.

## 2026-11-30: spec 05 task 5.3 — admission at transport accept
- `backend/bbs/index.ts` creates one admission controller shared by SSH and telnet. `backend/bbs/ssh.ts` admits from ssh2's pre-authentication connection callback and closes a refused client before handlers or a session exist. `backend/bbs/telnet.ts` admits at TCP accept and sends the one fixed refusal line before negotiation; both transports release exactly once on close or error.
- Proof: `tests/bbs/admission.test.ts` holds one telnet connection against a global limit of one, observes the exact second-telnet refusal, observes SSH refusal before ready, then proves that release permits SSH. `npm run typecheck` passed; admission, server and limits suites passed 11/11 tests.
- `npm run check:public` still reports only the same two pre-existing findings in `scripts/deploy/back-setup.sh`; task 5.3 changes no deploy file.

## 2026-11-30: spec 05 task 5.5 — root startup guard
- `backend/bbs/index.ts` calls the injectable `assertNotRoot()` before repository, host-key or listener work. User id 0 throws the fixed one-line reason consumed by the existing CLI error path; a missing `process.getuid` is explicitly documented and skipped for Windows.
- Proof: `tests/bbs/server.test.ts` checks user id 0, user id 1, unavailable user ids and `startBbs()` rejection. `npm run typecheck` passed; the server suite passed 5/5 tests.
- `npm run check:public` still reports only the same two pre-existing findings in `scripts/deploy/back-setup.sh`; task 5.5 changes no deploy file.

## 2026-11-30: spec 05 task 5.8 — injected security-timer tests
- `backend/bbs/ssh.ts` starts a pre-shell timer at accepted SSH connection and clears it only at shell or connection end. `backend/bbs/connection.ts` uses an injected timer scheduler for idle and total-session deadlines, and closes idempotently. `backend/bbs/index.ts` passes the proposed limits and scheduler without exposing address data.
- Proof: `tests/bbs/timeouts.test.ts` uses a deterministic injected scheduler to close an authenticated client that never requests a shell and a connected BBS session exactly at their configured deadlines; the proposed defaults remain 30 seconds and 30 minutes. Together with `tests/bbs/server.test.ts`, `limits.test.ts` and `admission.test.ts`, task 5.8 covers injected user id, global and per-address caps, pre-shell timeout and total session time. `npm run typecheck` passed; the focused suites passed 14/14 tests.
- `npm run check:public` still reports only the same two pre-existing findings in `scripts/deploy/back-setup.sh`; task 5.8 changes no deploy file.

## 2026-11-30: spec 05 task 5.9 — admission properties P2 and P3
- Added `tests/bbs/limits-properties.test.ts`. P2 generates up to 200 connect/close steps across eight address keys, checks the global and per-address invariants after every step, and releases all accepted handles to require final active count zero. P3 generates up to 120 arrival deltas for one IPv6-/64 key and compares every result with an independent rolling-minute oracle.
- Proof: fast-check ran 200 cases for each property. `npm run typecheck` passed; the property and unit limit suites passed 8/8 tests.
- `npm run check:public` still reports only the same two pre-existing findings in `scripts/deploy/back-setup.sh`; task 5.9 changes no deploy file.

## 2026-11-30: design iterations — what the steering caught
- `journalism-grounding.md`, "The `verified` field": the case card printed "2026-10 확인 / verified" for a record's as-of date. It now reads "기준 / as of" (PR #112).
- `journalism-grounding.md`, excerpt rules: the floor room and the reading room share one gate, `isQuotable` in `lib/terminal/reading.ts`. Only non-wire Seoul Economic Daily articles and SEC filings show an excerpt; `tests/terminal-reading.test.ts` covers it (PR #107).
- `retro-ux-accessibility.md`, palettes: the SIGNAL restyle, the phone ring and the keycaps use amber `#FFB000` on `#120C00`. The keycap labels measure 10.0:1 and the F-numbers 7.1:1, replacing the `opacity .75` patch from #103 (PR #113).
- `design-copy-rules.md`, rule 7: captures come only from `npm run shot`. `scripts/shot.ts` now starts `next dev frontend` and reuses a running server (PR #97).
- Full account: `docs/worklog/2026-11/2026-11-30-arrival-versions-and-terminal-trim.md` and `docs/kiro/README.md`, "Design iterations".

## 2026-11-30: spec 06 terminal object — what the spec and the tests caught
- **The tokenizer did not know `ESC 7` / `ESC 8`.** `lib/terminal/ansi.ts` split them into ESC plus a visible digit. `tests/terminal/ansi-region.test.ts` failed first, and the pattern now covers them.
- **A full-screen redraw would have wiped the bars.** `Grid.clear()` cleared all 25 rows. With a scrolling region it now clears only rows 2–24 (`tests/terminal/grid-region.test.ts`).
- **The pager never released a pressed key.** The frame was redrawn only at the `ATLAS>` prompt. A long result (`HELP`, `ARTICLES`) ends at a pager prompt instead, so the clock froze and the pressed F-key stayed inverse. `tests/terminal/session-frame.test.ts` caught both; the pager prompt now redraws the frame too.
- **The design assumed the wrong path to the SSH client.** The design said the client receives DECSTBM. Task 6.1 showed that `connection.ts` sends grid diffs through `VtRenderer`, so the client gets the bars as ordinary cells and parity holds by construction. `tests/properties/frame-parity.test.ts` checks it on 40 random input sequences. The design and its risk note were corrected.
- **The glass was 60% full.** The older rule `.term-wrap .screen { height: … }` beat the 4:3 aspect ratio, so the grid used 640 of 869 px. A Playwright measurement found it; with the fix the grid fills 92% of the glass (requirement 6.2 asks for 90%).
- **`check:public` flagged the font license.** `OFL.txt` names its author with an e-mail address and must ship verbatim. The guard now skips that one exact path.
- Checks: `npm test` 69 files and 594 tests; `check:private` OK; `check:i18n` 0 issues; captures in `docs/design/terminal-object/v1/`.

## 2026-11-30: spec 07 PC tongsin screen
- **Why.** The terminal looked like a generic amber CRT. 1990s Korean PC tongsin services used light grey on DOS blue, boxed menus drawn with KS X 1001 line characters, and numbered board lists. Spec 07 (`.kiro/specs/07-pc-tongsin-screen/`) moves the engine to that idiom, so the web canvas and SSH/telnet clients get the same screen.
- **Steering changed first.** `retro-ux-accessibility.md` allowed only ASCII boxes and listed amber and green only. The amendment adds the `pc` palette as the default and allows `┌─┐│└┘` around menus; trees stay ASCII.
- **Contrast is a test.** `tests/terminal/pc-tongsin.test.ts` measures every colour of the blue palette against `#0000AA` (lowest: red 4.9:1).
- **Width is a test.** The boxed menu and the board-style `ARTICLES` are checked line by line with `displayWidth()` in both languages; below 79 columns the menu falls back to the plain list.
- **Font.** Neo둥근모 Code (OFL, 8×16 DOS Hangul) replaces Galmuri in VER 3. `check:public` keeps its license exemption on the new `fonts/neodgm/OFL.txt` path.
- Known limit: on a 390 px phone the 80-column grid pans sideways (spec 06), so the right-hand menu boxes start off screen.
- Checks: `npm test` 70 files and 602 tests; `check:private` OK; `check:i18n` 0 issues; captures in `docs/design/pc-tongsin/v1/`.

## 2026-11-30: modem connect sound (`DIAL` / `ATDT`)
- **Why.** The 1990s Korean PC tongsin experience starts with the modem's connect sound. Two reference videos were used for the order of events only. No audio from them is used; the sound is synthesised in the browser (Web Audio), so there is no third-party audio in the repository or the site.
- **Score as data.** `lib/terminal/modem.ts` lists what plays when: dial tone (350+440 Hz), DTMF "1998" with the standard pairs, a relay click, one ring, the 2100 Hz answer tone with a phase reversal every 450 ms, the 2400 Hz and 1200 Hz V.22bis carriers, a training burst of noise around both carriers, then a quieter data-mode hiss. The player (`frontend/components/modem-audio.ts`) cuts everything outside 300–3400 Hz, like a phone line. Total 7.5 s; any key skips it.
- **Browser rule.** Browsers block sound without a key press, so the sound is tied to the command (`DIAL`, `ATDT`, `접속음`) and not to page load. The existing sound switch (`atlas.sound` in localStorage) is respected; with it off, `CONNECT 2400` appears at once.
- **SSH/telnet.** The command prints `ATZ / OK / ATDT 1998 / CONNECT 2400` as text; only the browser plays the sound.
- **Checked.** `tests/terminal/modem.test.ts` (DTMF pairs, order, 2100 Hz reversal, carriers, duration under 9 s, gains). A Playwright run rendered the real player offline and measured the expected frequencies at the expected times (350/440 Hz at 0.4 s, 697/1209 Hz for the digit 1, 2100 Hz at 4.0 s, 2400 and 1200 Hz carriers). Not checked: how it sounds through real speakers; a person has to listen.
- **F5 / TO 2026 uses the same sound.** `DialRing` now plays the modem connect sound instead of the two-burst phone ring, and lasts until the sound ends (7.5 s; any key or click skips). With sound off it still lasts 1.5 s, and pressing "Sound off" mid-sound shortens the wait to 1.5 s. The handset shakes slower (0.32 s) because it now shakes for 7 s. A Playwright run on the dev server showed the new text, and the overlay closed at 7.7 s.
- **No first-visit limit (owner request).** The sound used to play once per tab (`atlas.dial.seen` in sessionStorage). It now plays on every F5 / `TO 2026`; only visitors with reduced motion skip it, and any key or click skips the wait. A Playwright run pressed F5 twice in one page and both times showed the overlay.

## 2026-11-30: connect prologue proposal (`?prologue=connect`, awaiting approval)
- **Proposal, off by default.** `ConnectPrologue` shows a black modem screen (`ATZ`, `OK`, `ATDT 1998`) and "Press any key to connect". The first key or click plays the connect sound, then `CONNECT 2400` appears, the screen turns DOS blue and the terminal follows. A second key skips; sound-off visitors wait 0.5 s; reduced motion skips it all. Only `?prologue=connect` shows it; the default first screen is unchanged until the team lead approves (plan: `docs/design/prologue-connect/v1/plan.html`).
- **Why a key press.** Browsers block sound without a key or click, so the press is the only moment the sound can start.
- **A harness lesson.** The first version started on `pointerdown` and removed its own button before the click finished; `npm run shot --click` waited until it timed out. It now starts on `click`, which also means a press that is dragged away does not start it.
## 2026-11-30: deploy on every merge to main (CI/CD)
- **Problem.** Each release needed a person to ask for a manual deploy from a laptop with AWS credentials.
- **Change.** `.github/workflows/deploy.yml` runs on every push to `main`: typecheck and tests, AWS sign-in with GitHub's OIDC token (no stored key), build, upload, invalidate, and a live-site check. `scripts/deploy/ci-setup.sh` creates the role once (`DRY_RUN=1` prints the policies). `scripts/deploy/front.sh` takes `DISTRIBUTION_ID` from the environment.
- **A trap avoided.** The upload mirrors `site/` with `--delete`, so a CI build without `frontend/public/fulltext/` would delete the 188 full texts from the live site. The workflow copies them back from the bucket first and stops if fewer than 150 are found. It never scrapes sedaily.com from GitHub's servers (the 2 s per request limit and the site's request cap were meant for one person's laptop).
- **Least privilege.** The role can be assumed only from `refs/heads/main` of this repository and can only list and write the bucket and invalidate the one distribution. The other `atlas-gha-*` roles in the account belong to other projects and are not used.
- **Checked.** The setup script's two JSON documents parse; the workflow YAML parses; both shell scripts pass `bash -n`; 188 full texts are in the bucket today. `shellcheck` and `actionlint` are not installed here (unverified).
- **Not done.** The role does not exist yet and the variable is not set, so the workflow has never run end to end. A person with IAM rights has to run `ci-setup.sh` (steps in `docs/DEPLOY.md`, section 8).
## 2026-11-30: the line drops at 1999-08-26 (storyline step 2)
- **STORY paged on the framed screen.** `STORY` drew 22 lines, but with the status line and the F-key bar a page holds 21 (`PAGE_LINES_FRAMED`), so the default VER 3 screen showed `-- 1/2 [N]ext` and the bottom of the page was on page 2. The existing test only ran without the frame. The content area is now 9 rows (22 → 21 lines), and `tests/terminal/story.test.ts` runs every year in both languages on the framed screen and expects one page.
- **NO CARRIER.** On the 1999 screen (workout of 12 affiliates, 1999-08-26) the last line is `NO CARRIER  ATDT 2026 to redial`: the collapse is not explained, the line just drops (storyline act 2). 1998 and 2000 keep the old hint line. No sound.
- **ATDT 2026 is a real command** and means the same as `TO 2026` and F5. `ATDT` or `ATDT 1998` still plays the first connect sound.
- Plan: `docs/design/narrative/pc-tongsin-storyline.md` (PR #123). The drop is per screen, not a session state: going back to `STORY 1998` shows the connected hint again.
## 2026-11-30: F5 redials 2026 (storyline step 1)
- **What was wrong.** F5 played the connect sound with the number 1998 while going to 2026, and it did so from a screen that was already connected, behind a phone icon that did not match the PC tongsin screen.
- **Now.** The overlay is the DOS-blue screen with modem words: `ATH0`, `NO CARRIER`, `ATDT 2026`, then `CONNECT 2400` when the sound ends. The dialled tones are 2-0-2-6 (`modemSegments('2026', { hangup: true })` adds a hang-up click and shifts the dial by 450 ms). The number is the destination year. The lines are the modem's standard replies, not a claim about any real network (`design-copy-rules.md` 5).
- **Checked.** `tests/terminal/modem.test.ts` (digits 2-0-2-6, hang-up lead, non-digits ignored). A Playwright run rendered the player offline and measured 697+1336 Hz (2), 941+1336 Hz (0), 770+1477 Hz (6), no 852 Hz (9); the overlay closed at 8.4 s. Not checked: how it sounds through real speakers.
- Plan: `docs/design/narrative/pc-tongsin-storyline.md` (PR #123), act 3.

## 2026-11-30: the connect prologue is the default first screen
- **Approved** (option A of `docs/design/prologue-connect/v1/plan.html`). A new tab now starts with the black modem screen; one key or click plays the connect sound, `CONNECT 2400` turns the screen blue and the terminal follows.
- **Rules.** Once per tab session (`atlas.prologue.seen`). Not with `?concept=...`. `?prologue=0` skips it, `?prologue=connect` always shows it, `?prologue=1` is the old black prologue. Reduced motion skips it. Automated browsers (`navigator.webdriver`) skip it by default so `npm run shot`, the video tools and checks do not wait for a key.
- **Checked** in a browser that does not report automation: the default shows it; a key plus a second key reaches the terminal; a reload in the same tab skips it; `?prologue=0` and `?concept=case` skip it; an automated browser skips it.
- **Rollback.** Revert this commit, or redeploy `5c605da` (the state before this change).

## 2026-12-01: the full redial sound plays once per tab
- **Problem.** Every F5 / `TO 2026` / `ATDT 2026` played the full connect sound, so going from the terminal to 2026 took about 14 s on the live site (8.1 s redial, then about 5 s for the 3D scene; the top-bar switch took 5.3 s). A visitor who moves between the two screens, and a demo video, waits 8 s each time.
- **Change (owner decision, reverses the 2026-11-30 "no first-visit limit").** The first redial of a tab session plays the full sound. Later redials show the same modem lines (`ATH0`, `NO CARRIER`, `ATDT 2026`, `CONNECT 2400`) for 1.5 s with no sound, the same screen a sound-off visitor already saw. The PC tongsin grammar stays in the words; only the wait is cut.
- **Rules.** Recorded in `atlas.dial.rung` (sessionStorage), with an in-page fallback. A visitor with sound off does not use up the first ring, so turning sound back on still plays it once. The decision is taken in the F5 handler (`takeFirstRing()` in `App.tsx`), not in a render or effect, so React's development double run cannot eat the first ring. Reduced motion still skips the screen.
- **Checked** on the dev server with Playwright: first F5 8.7 s with the sound-off button; second F5 1.8 s, no button; after a reload in the same tab 1.8 s; a new tab session 8.4 s again; sound off 1.8 s. Not checked: the 3D load time after the redial (about 5 s) is unchanged by this commit.

## 2026-12-02: two judge-visible wording fixes found by the submission QA
- **Group summary.** It said the former companies "now sit inside eight groups and companies" and named eight. The successor records name more current groups (HD Hyundai, Woori Financial, SM and AJIN as well), and `TRACE daewoo` prints the summary directly above that tree, so the screen contradicted itself. The summary now names no count: "other groups and companies, among them Hanwha, POSCO and Mirae Asset". No fact was added; the three names are in the successor records.
- **Ask cache.** The archive hash changed with the summary, so `data/cache/answers.json` was rebuilt (`scripts/build-cache.ts`, model wording through the citation guard). The old English answer "DSME, Daewoo Shipbuilding's company, is now part of Hanwha Group" is gone. Two Korean model answers came out broken or stiff ("…최종 완료했고. 2023년…"); those two use the rule-based answer the builder produces without the model. 33 entries, 17 worded by the model. Every answer was read before commit.
- **Checked.** `validate:data` and `check:i18n` 0 issues; full `vitest run` 79 files, 674 tests; `typecheck`; `check:private`.

## 2026-12-03: spec, steering and About cleanup before submission
- **About.** The GitHub description is English ("Kiroween 2026 (Resurrection) - ATLAS Lineage: a working 1998 Korean PC-communication terminal and a source-grounded lineage archive of the Daewoo Group"), the Website field is https://al.sedaily.ai, and ten topics are set. The Korean "(서울경제 인턴십/출품)" is gone.
- **Steering.** `product.md` no longer reads as if a judge must connect over SSH. The judge path is the browser at https://al.sedaily.ai with no login; `npm run bbs` is the same engine on loopback, and opening a public port is issue #1, still undecided.
- **Specs.** Every `tasks.md` now uses one set of marks: `[x]` built and checked here, `[~]` built differently or in part, `[-]` not built on purpose with the reason on the line, `[ ]` open and owned by someone. Spec 04 Research Ingest is marked deferred box by box (2 built, 34 not built on purpose). Spec 05 was reconciled again against the code: 37 `[x]`, 29 `[~]`, 13 `[-]`, 0 open; what remains is a person's approval or a port that is not opened. Group boxes now match the boxes inside them (spec 03).
- **Numbering.** The two 04 folders keep their names; each `tasks.md` says why, and spec 04's requirement 11.2 now gives the current hook count (13 entries in 10 files).
- **Where it stands.** `docs/kiro/README.md` gained a table with each spec's state, so the deferred work reads as a decision, not an abandoned build.
- **Checked.** `typecheck`, 686 tests, `validate:data` (0 issues), `check:i18n` (0 issues), `check:gitignore`, `check:private`, `check:public` and `next build` pass on this commit.
