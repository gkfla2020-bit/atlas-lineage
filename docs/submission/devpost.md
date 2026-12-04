# Devpost submission text (draft, 2026-12-01)

Source of the wording: `docs/design/narrative/worldview.md`. Every number below is read from the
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

In 1999 it was said to be over. Daewoo, Korea's second-largest group in 1998, went into a creditor
workout and was gone by 2000. Its pieces did not disappear: they live on under other names, inside
other groups. A foreign analyst who sees Hanwha Ocean or POSCO International today often cannot
trace either back to Daewoo.

We wanted to bring back the way of reading of 1990s Korean dial-up PC communication (dial in,
numbered menus, typed commands, a line that drops), working for real rather than as a look, and
point it at the question people actually ask: where did the company I know today come from?

## What it does

- **Dial in.** The site opens on a modem screen: `ATZ`, `OK`, `ATDT 1998`, the connect sound,
  `CONNECT 2400`. The 1998 terminal is an 80×25 character screen with a status line and a
  function-key row, numbered menus in boxes and commands such as `TRACE`, `WHOIS`, `LINEAGE`,
  `SOURCE`, `READ` and `GO US`. A number opens a Seoul Economic Daily article in full, inside the
  terminal.
- **Hang up, then redial 2026.** In `STORY 1999` the line drops after the workout of 1999-08-26
  (`NO CARRIER`). `F5` redials (`ATH0`, `ATDT 2026`) and a 3D world plays the story by itself:
  eleven recorded events from 1998 to 2026 with a moving camera, ending with the four states of the
  18 traced companies (Still here, Last known, Ended, Record gap).
- **Check the record.** The explorer shows a company's lineage graph, each event's sources and
  status, and the gaps. A microfilm-style reader shows the original. A shared link reopens the same
  company, event and year.
- **Compare.** Ten selected U.S. case studies from SEC EDGAR filings, labelled by their own events
  (for example `Enron · Chapter 11, 2001`), never by a survived/dead binary.
- **Ask the archive.** Answers only from the archive's own sentences, each with its source. A
  citation check drops any sentence without a source or with a number the records do not contain;
  when the records do not cover a question, it says so.
- **Real dial-in.** The same terminal session runs over SSH and telnet
  (`ssh -p 1998 guest@127.0.0.1` after `npm run bbs`), cell for cell the same screen as the web.
- **Phones.** A key bar under the monitor and tappable menu lines send the keystrokes a typist
  would, so the 1990s grammar works on a phone without opening the keyboard.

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
- **Kiro.** Nine specs (requirements, design, tasks), among them the terminal, the graph engine,
  the archivist, continuity, the terminal object, the PC communication screen and the 2026 3D world
  (written after the build, from its tests); nine steering files;
  hooks that run the validator and tests on save; an MCP server that exposes the archive to the
  agent. Details: `docs/kiro/README.md`.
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
| Potential Impact | Inspiration, What it does (Check the record), What's next | Trace from today's company name; one file per new group |
| Technological Implementation | How we built it, Challenges | SSH = web screen test, validator refusing a wire excerpt, citation guard |
| Design | What it does (dial-in, 3D Watch, phones) | Connect screen, PC communication blue screen, 3D Watch, phone key bar |
| Innovation / Idea | Tagline, Inspiration | The resurrected interaction grammar applied to a real lineage question |
| Presentation | Video, README | 3-minute video (`docs/submission/video-script.md`) |

Unverified before submission: the live site shows the features above only after the next deploy
(on 2026-12-01 the live site had changes up to #140). The BBS is local until issue #1 is decided.
