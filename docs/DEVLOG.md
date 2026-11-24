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
