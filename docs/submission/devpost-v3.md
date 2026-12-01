# Devpost submission text v3 — reviewed candidate

Previous version: `devpost-v2.md`. Review: `submission-review-v1.md`. This version narrows the claim
to a demonstrable task, uses three core product roles and keeps measured demand outside the claim.
Every number must still be checked against the final live build.

---

## Title

ATLAS Lineage: dial 1998 to find where today's companies came from

## Tagline

A working Korean dial-up terminal that traces today's company names back through the vanished Daewoo
Group, with a source or an explicit gap at every step.

## Category

Resurrection. Submitted by Seoul Economic Daily (Organization).

## Inspiration

Hanwha Ocean took that name in 2023. Which Daewoo lineage led there?

The archive's answer crosses separately reported events: Korea Development Bank support during the
1999 breakup, the 2000 split that formed Daewoo Shipbuilding, workout exit in 2001, renewed support
during the 2015 accounting-fraud scandal, and Hanwha's acquisition in 2023. A reader's question is a
path across time; corporate news and filings are written as individual events.

ATLAS Lineage turns those events into a chronological, source-linked path from a company name used
today. Its first corpus traces 18 former Daewoo affiliates through 87 recorded events and 83 source
records. Twenty-one gaps remain visible instead of being filled with what everyone "knows." These
numbers describe the archive, not measured demand or time saved.

We resurrected the interaction grammar of 1990s Korean PC communication to enter that record: dial
in, choose a number, type a command, open the evidence and lose the line. The old interface does not
hide the answer for nostalgia. It is a working way to navigate the archive.

## What it does

- **Find the path.** `WHOIS Hanwha Ocean` resolves the current name to the archived Daewoo
  shipbuilding lineage, prints a summary and lists the transitions in order.
- **Open the evidence.** The WHOIS evidence line names every counted source. `SOURCE <id>` opens one
  in the terminal. Explorer shows the same event's sources, review state and recorded gap; microfilm
  opens the original.
- **Keep uncertainty visible.** An opened page is not called reviewed. A missing contemporary record
  remains a gap. The graph draws no unsupported successor edge.
- **Move through time.** `STORY 1999` ends with `NO CARRIER`; `F5` redials 2026. Watch carries the
  record through time, while Trace offers a compact path preview.
- **Ask without adding facts.** The archivist uses archive facts and cites the source. A citation
  guard removes an unsupported sentence or number. If the archive does not cover a question, it
  says that the information is not recorded.
- **Use one terminal everywhere.** One command engine produces the same 80×25 state for the browser,
  SSH and telnet. Phone controls send the same keystrokes rather than replacing the terminal grammar.
- **Compare outcomes precisely.** Ten selected U.S. companies use SEC EDGAR records and their own
  event labels, such as `Enron · Chapter 11, 2001`, instead of an alive/dead binary.

## How we built it

- **One record.** `data/groups/daewoo.json` is the shared source for the terminal, Watch, graph,
  explorer and archivist. `data/global/us-corpus.json` holds the U.S. comparison corpus.
- **One terminal state.** Isomorphic TypeScript writes an 80×25 grid with CP949 display widths.
  Canvas renders it in the browser; SSH and telnet transmit VT100 bytes. A property test replays the
  transport and compares the result with the web grid.
- **One editorial rule through Kiro.** Journalism steering keeps “no claim without an accepted
  source” in every relevant task. Specs turn it into requirements. The validator reproduces a
  refusal for an unsourced event and a forbidden wire excerpt. Property tests attack citation
  invariants with generated drafts. A read-only MCP server lets Kiro trace the same public archive
  the product reads.
- **Deliberate boundaries.** Hooks are configured to run focused checks and their commands and
  matchers are tested in CI. We do not claim a Kiro IDE hook execution was observed unless the final
  recording captures one.
- **Stack.** Next.js, React, three.js, React Flow, `ssh2`, Node `net`, Amazon Bedrock behind one AWS
  Lambda, S3, CloudFront, Vitest, fast-check and Playwright.

## Challenges we ran into

- **A terminal, not a terminal picture.** Double-width Hangul and ambiguous box characters do not
  render consistently across CJK terminals. The VT renderer repositions the cursor after ambiguous
  glyphs so the browser, SSH and telnet keep the same cells.
- **A path, not a confident guess.** Common knowledge is not an accepted successor relation. If a
  source does not state a link, the archive records the gap and draws no edge.
- **One record, several views.** The screens began to repeat one another. We reduced the core task to
  three roles: Terminal finds the path, Explorer verifies the event and microfilm shows the original.
  Watch is narrative; Trace is preview.

## Accomplishments that we're proud of

- The PC-communication grammar works from `ATDT 1998` to `NO CARRIER` over the web, SSH and telnet.
- A current company name resolves to a chronological path whose claims open their evidence.
- `npx tsx scripts/demo-blocked.ts` reproduces two editorial failures: a pasted wire excerpt and an
  event with no source are both blocked while the original archive passes.
- The core archive and grounded compiler continue to work when the optional language-model path is
  unavailable.

## What we learned

- A persistent instruction becomes trustworthy only when violating it produces a visible failure.
- A current company name is a better entry point than a history lesson.
- A gap is useful data when the alternative is an unsupported edge.
- Not every product surface belongs in the core demonstration.

## What's next

- Human content review for records currently marked only as source opened.
- Additional vanished groups after the same source and gap rules are satisfied.
- A decision on public internet access for the SSH/telnet BBS. The web terminal remains available
  without login.

## Built with

typescript, next.js, react, three.js, react-flow, node.js, ssh2, amazon-bedrock, aws-lambda,
amazon-s3, amazon-cloudfront, vitest, fast-check, playwright, kiro

## Links

- Live: https://al.sedaily.ai/
- Code (MIT): https://github.com/gkfla2020-bit/atlas-lineage
- Video: (YouTube link after upload)

---

## Team control

- Problem boundary: `problem-definition-v1.md`
- Fifteen-second answers: `judge-defense-v1.md`
- Review of v2: `submission-review-v1.md`
- Matching film: `video-script-v3.md`
- Do not publish the unresolved eight-group/12-group calculation.
