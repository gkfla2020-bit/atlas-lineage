# Devpost submission text v2 — Hanwha Ocean proof chain

Source of the wording: `docs/design/narrative/worldview-v2.md`. Every number below is read from the
repository (`data/groups/daewoo.json`, `data/global/us-corpus.json`, `.kiro/`) and must be checked
against the live site before submission. Paste each section into the matching Devpost field.

---

## Title

ATLAS Lineage: dial 1998 to find where today's companies came from

## Tagline (one line)

The 1990s Korean dial-up BBS, resurrected as a working terminal, used to trace where the pieces of
the vanished Daewoo Group went, with every fact linked to its source.

## Category

Resurrection. Submitted by Seoul Economic Daily (Organization).

## Inspiration

What was Hanwha Ocean in 1998? The answer is not one rename or one acquisition. In this archive, it
runs through Daewoo Shipbuilding, creditor support, a 2000 split, workout exit, renewed KDB support
and Hanwha's 2023 acquisition. Each step was reported at a different time, often under a different
name.

Daewoo was Korea's second-largest group in 1998 and was dissolved in 2000. We traced 18 of its core
companies through 87 recorded events and 83 accepted sources. We also recorded 21 gaps instead of
filling them with what everyone "knows." The problem is not a shortage of articles. A reader who
starts with a company name used today has no single, checkable path back through the names, owners
and events that produced it.

We resurrected the interaction grammar of 1990s Korean dial-up PC communication—dial in, choose a
number, type a command, open the source, lose the line—and pointed it at that current question. The
old interface is not the answer hidden for nostalgia; it is a working way to enter a lost record and
follow every step.

## What it does

- **Start with today's name.** Ask `WHOIS Hanwha Ocean`. The terminal names the 1998 entity, gives a
  summary and prints the year-by-year chain. It gives the answer and the process; the film is what
  chooses when to reveal it.
- **Dial into the archive.** The site opens on `ATZ`, `OK`, `ATDT 1998`, the connect sound and
  `CONNECT 2400`. The result is a real 80×25 character screen with numbered menus, typed commands,
  a status line and function keys.
- **Open the evidence.** Every counted source appears on the WHOIS evidence line. `SOURCE <id>` and
  numbered article results open the record in the terminal. Explorer shows the same event's sources,
  review state and gap note; microfilm opens the original.
- **Hang up, then redial 2026.** `STORY 1999` ends with `NO CARRIER`. `F5` redials 2026 and Watch
  carries the same record from the 1998 chamber to today's companies. The modern graph keeps the
  selected company and event in view.
- **Keep uncertainty visible.** A source page that opened is not called reviewed. A missing
  contemporary record remains a gap. The archive draws no unsupported successor edge.
- **Ask the archive.** Answers use only archive sentences and cite their source. A citation guard
  drops a sentence without a source or with a number absent from the records; an uncovered question
  gets an explicit "not recorded" answer.
- **Use one terminal everywhere.** The browser, SSH and telnet use the same command engine and
  80×25 state. On a phone, the touch bar and menu lines send the same keystrokes a typist would.
- **Compare without a false binary.** Ten selected U.S. case studies use SEC EDGAR filings and are
  labelled by their own events, such as `Enron · Chapter 11, 2001`, never simply alive or dead.

## How we built it

- **One engine, three screens.** The command engine (`lib/terminal/`) is isomorphic TypeScript. It
  writes an 80×25 grid with CP949 widths (Hangul takes two cells); the browser draws it on canvas and
  the SSH/telnet servers send it as VT100 bytes. A property test replays the bytes into a VT screen
  model and checks it equals the web grid.
- **One record.** `data/groups/daewoo.json` holds 18 companies, 87 events, 83 sources and 21
  recorded gaps; `data/global/us-corpus.json` holds 10 U.S. companies with 44 events and 85 SEC
  sources. The terminal, the 3D world, the graph and the archivist read the same files.
- **Rules as code.** The journalism rules (no fact without an accepted source, no successor inferred
  from general knowledge, other outlets shown only with our own sentence) are written once as Kiro
  steering and enforced by a validator, tests and hooks.
- **Kiro changed what could ship.** Journalism steering keeps the source rules in every task. Eight
  specs turn those rules and the terminal behavior into requirements, designs and checked tasks.
  The validator refuses an unsourced event or forbidden wire excerpt; property tests attack the
  parser, transport parity and citation guard with generated input. A read-only MCP server lets Kiro
  search and trace the same public archive the product uses. The evidence map is in
  `docs/kiro/README.md`.
- **Hooks are configured, not assumed as evidence.** Save hooks point data, terminal and archivist
  changes at their focused checks. The commands and matchers are tested in CI. We do not claim an
  IDE hook execution was observed unless the final recording captures it.
- **Stack.** Next.js and React (static export on S3 + CloudFront), three.js for the 3D world, React
  Flow for the graph, `ssh2` and Node `net` for the BBS, Amazon Bedrock behind a citation guard in
  one AWS Lambda, Vitest and fast-check.

## Challenges we ran into

- **Making it real, not a costume.** A CSS terminal would have been easy. Making the browser, SSH
  and telnet show the same 80×25 screen, with double-width Hangul and box-drawing characters that
  CJK terminals render at different widths, took a VT renderer that repositions the cursor after
  every ambiguous-width glyph.
- **Saying only what a source says.** A successor everyone "knows" is not a fact until an article
  states it. Where no accepted source supports a successor, the archive draws no line and records
  a gap. An opened source page is labelled "opened, not yet reviewed", never "verified".
- **One story, many screens.** The terminal, the 3D story and the explorer began to repeat each
  other. We gave each screen one question to answer: connect, live through it, understand one
  company, check the record, read the original.

## Accomplishments that we're proud of

- The 1990s PC communication grammar works end to end, from `ATDT 1998` to `NO CARRIER`, on the web,
  over SSH and telnet, and on a phone.
- Every event links to its source, and the gaps stay visible.
- The journalism rules are enforced by code: a pasted wire excerpt or an unsourced event is refused
  by the validator (`npx tsx scripts/demo-blocked.ts`).

## What we learned

- A rule the agent must follow every time works only when it can fail: every steering rule that
  matters is also a validator code or a test.
- Writing the requirement first saved work. Screens iterated without a spec produced features that
  were removed a day later; the next terminal change went through a spec first.

## What's next

- More vanished groups. A new group is one file in `data/groups/` and one line in the registry.
- Human review of every research event (opened is not reviewed).
- Opening the BBS to the internet for judges and readers, once it is approved.

## Built with

typescript, next.js, react, three.js, react-flow, node.js, ssh2, amazon-bedrock, aws-lambda,
amazon-s3, amazon-cloudfront, vitest, fast-check, playwright, kiro

## Links

- Live: https://al.sedaily.ai/
- Code (MIT): https://github.com/gkfla2020-bit/atlas-lineage
- Video: (YouTube link after upload)

---

## For the team: how each section answers the judging criteria

| Criterion | Where it is answered | Proof to show |
|---|---|---|
| Potential Impact | Inspiration, today's-name WHOIS path | Hanwha Ocean → 1998 entity → recorded events → original source |
| Technological Implementation | How we built it, Challenges | steering → spec → validator refusal → property test → MCP/product |
| Design | What it does, one-screen-one-job rule | terminal finds; Watch carries time; Explorer verifies; microfilm shows original |
| Innovation / Idea | Tagline, Inspiration | one 80×25 state over browser, SSH and telnet; corporate lineage as the use case |
| Presentation | `docs/submission/video-script-v2.md` | live product at 0:00; one company and one proof chain under 3:00 |

Submission control and eligibility gate: `docs/submission/judging-scorecard.md`.

Unverified before submission: repository public visibility, final public video, real SSH capture,
logged-out link checks and the final live judge path. The BBS remains local unless issue #1 is
approved. Do not publish the unresolved eight-group/12-group calculation.
