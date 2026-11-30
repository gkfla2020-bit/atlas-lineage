# Requirements: 05 Teammate Port

**Status:** approved on 2026-11-24; port paused after group 2 on 2026-11-24; see docs/HANDOFF.md

## Introduction
On 2026-11-24 the product owner decided that spec 05 is no longer "build the MCP server".
It is "port the teammate's work": the teammate (GitHub gkfla2020-bit) built a larger
prototype in a separate repository, and the parts listed below enter this repository as new
commits. This repository (`atlas-lineage`) is the submission repository. The teammate's
repository is a read-only source: it is never a remote of this repository and nothing is
fetched, merged or cherry-picked from it.

The teammate's work was read from a read-only local clone of the teammate repository, kept
outside this repository, at its commit `a78df27` (31 commits, 171 files). The private
inventory report records the file map, sizes, line numbers, couplings and the BBS security
reading. This spec states the decisions; it does not repeat the report's names or paths.

Rules in force: `.kiro/steering/journalism-grounding.md`, `research-data.md`, `product.md`,
`tech.md` and `structure.md`. Where the teammate's work conflicts with a steering file,
steering wins and the conflict is an open question (see the end of this file). Nothing in
this spec ports any file: the port starts only after the product owner approves it.

### Measured input (private inventory report, 2026-11-24)
| Item | Count |
|---|---|
| Teammate commits at `a78df27` | 31 (26 by the teammate, 4 old commits of this project, 1 merge) |
| Files at that commit | 171 |
| `lib/terminal/` in the teammate repository / in this repository | 13 files, about 109 KB / 1 file (`engine.ts`) |
| BBS (`backend/bbs/`) | 4 files, 16,355 bytes |
| Test files | 36: 24 test files, 4 helpers, 8 snapshots |
| `data/groups/daewoo.json`: ids added or removed against ours | 0 (56 sources, 18 affiliates, 62 events, 21 gaps on both sides) |
| `data/groups/daewoo.json`: field changes against ours | 381 (see Requirement 6) |
| Files that exist in both repositories with different content (not counting `docs/mockup/`) | 27, among them `lib/terminal/engine.ts`, `lib/types.ts`, `lib/text/width.ts`, `lib/mock/archivist.ts`, `components/Microfilm.tsx`, `components/Terminal1998.tsx`, `components/App.tsx`, `package.json`, `data/groups/daewoo.json`, 5 spec files, 2 steering files |
| New npm packages in the teammate's lockfile | 94 (92 behind two new direct dependencies), 2 removed (`@xterm/*`) |

### Glossary
- **Source clone**: the read-only local clone of the teammate repository.
- **Port commit**: a commit in this repository that adds or updates files from the source
  clone, authored as in Requirement 2.
- **Adaptation commit**: a commit authored by this repository's own identity that changes
  ported files to meet the rules here (cut an excluded part, rename a field, replace a path).
- **Exclusion list**: the private, local list of strings from the source clone that must
  never enter this repository (Requirement 4.5). It lives outside the repository.
- **Derived view**: a value the loader computes from the stored data at run time instead of
  the data file storing it.
- **Verification record**: an entry in `data/verification/sources.json` written by
  `verify:sources` (spec 02), which counts a source as verified only on an excerpt match.

## Requirement 1: The source clone stays read-only
**User story:** As the product owner, I want the submission repository to stay independent
of the teammate's repository, so that its history, rules and data are ours.

1.1 THE SYSTEM SHALL NOT add the teammate repository as a remote, and SHALL NOT fetch, pull,
merge, rebase or cherry-pick from it.
1.2 THE SYSTEM SHALL read the source clone only to read files and to compare them, and SHALL
NOT write to it, run `npm`, tests or any code in it, or fetch into it.
1.3 THE SYSTEM SHALL bring a file in by copying it into this working tree and committing it
as a new commit. No commit object, tree or ref of the source clone enters this repository.
1.4 THE SYSTEM SHALL NOT push, add a remote or deploy as part of this spec.

## Requirement 2: Ported work keeps the teammate's authorship
2.1 Every port commit SHALL be authored by `gkfla2020-bit` with the GitHub noreply address
built from that account's numeric id (248151274, from the public GitHub user record of
`gkfla2020-bit`) and the host `users.noreply.github.com`. The committer SHALL be this
repository's own configured identity.
2.2 THE SYSTEM SHALL set the author for each port commit with the environment variables
`GIT_AUTHOR_NAME`, `GIT_AUTHOR_EMAIL`, `GIT_AUTHOR_DATE` and NOT `git config`, so the
repository configuration never changes.
2.3 Each port commit message SHALL name the teammate commit or commits at `a78df27` that last
changed the copied files and SHALL list every file added.
2.4 An adaptation commit SHALL be authored by this repository's own identity and SHALL say
which port commit it adapts and why.
2.5 After each port step THE SYSTEM SHALL show `git log --format` output with the author and
committer of every new commit and compare it with 2.1; the check is recorded in
`docs/DEVLOG.md`.

## Requirement 3: What is ported
3.1 THE SYSTEM SHALL port the BBS (`backend/bbs/`, 4 files), its terminal parts (`lib/terminal/`
13 files, `lib/text/cp949.ts`, `lib/archive/` files the terminal needs) and its tests.
3.2 THE SYSTEM SHALL port the MCP server `scripts/mcp/lineage-mcp.ts` so the
`lineage-archive` entry in `.kiro/settings/mcp.json` points at a file that exists.
3.3 THE SYSTEM SHALL port the 2400 bps terminal: output queue, modem handshake, SKIP and FAST
toggle (F2), GO and number menus, pager, summary header and the entity and business tags.
3.4 THE SYSTEM SHALL port the scripts that hooks and specs call: `scripts/validate-data.ts`,
`scripts/check-i18n.ts`, `scripts/check-gitignore.mjs`, `scripts/hooks/guard-gitignore.mjs`,
`scripts/lib/kiro-ignore.mjs`.
3.5 THE SYSTEM SHALL port the tests listed in Requirement 14, and the related specs and hooks
listed in Requirement 16.
3.6 THE SYSTEM SHALL bring in data from `daewoo.json` only as Requirement 6 allows.

## Requirement 4: What is not ported
4.1 THE SYSTEM SHALL NOT port the BigKinds usage-basis sentence: not the README text, not
`meta.note` in `daewoo.json`, not the rule in the source ledger.
4.2 THE SYSTEM SHALL NOT port any Yonhap excerpt or quote: not the 14 event excerpts, the
`additionalSources` excerpt, the source-level quote of the wire article `sed-10444915`, nor
the three cross-check notes the teammate turned into verbatim quotes.
4.3 THE SYSTEM SHALL NOT port the teammate's `meta.editor` text, the README's old rules
(sections on data and source rules, handoff mockup scope and open decisions), the teammate's
`docs/DEVLOG.md`, `docs/DEMO.md` or screenshots, and the teammate's steering files.
4.4 THE SYSTEM SHALL NOT port the SEC corpus (`data/global/us-corpus.json`,
`lib/archive/global.ts`, `tools/collect-sec.ts`, the `validate-us-corpus` hook, the
`us-corpus-sources.md` steering file, the US tests) or any other original-text corpus. Only
verified structured data may come in, and only through spec 04 or an approved data task.
4.5 BEFORE the first port commit THE SYSTEM SHALL build the exclusion list from the source
clone (the strings in 4.2, the BigKinds sentence, personal e-mail addresses, names) in a file
outside this repository. Before each commit it SHALL search the staged changes for every
entry and SHALL print only counts, never the matched text. A count above 0 stops the commit.
4.6 THE SYSTEM SHALL NOT port the dashboard and graph (`components/Dashboard2026.tsx`,
`components/dash/`, `components/MorphOverlay.tsx`, `lib/graph/`, `lib/terminal/morph.ts`)
in this spec. Open question 10 asks where they go.
4.7 THE SYSTEM SHALL NOT port the one-time tool `scripts/migrate-sources.ts` and SHALL NOT add
the `migrate:sources` script: it creates the fields Requirement 6 does not bring in.
4.8 The BBS data options that attach private research (`ATLAS_PRIVATE_DIR`, the private
archive types, loader, route and client) are part of the private research tooling of
Requirement 17 and are not ported.

## Requirement 5: Port order and commit shape
**User story:** As a maintainer, I want every step to build and pass its checks, so that a
half-ported tree never has to be explained.

5.1 THE SYSTEM SHALL port in the groups of the design (text and grid, archive, terminal core,
BBS, BBS hardening, scripts and MCP, web terminal, specs and hooks, tests, documents), and
SHALL NOT start a group before the previous group's checks pass.
5.2 The BBS SHALL NOT be ported before the terminal core and the archive layer it imports are
in place, because `backend/bbs/` cannot run without them.
5.3 FOR a file that exists in both repositories with different content THE SYSTEM SHALL NOT
overwrite this repository's version with the teammate's. It SHALL apply the teammate's change
as a reviewed merge on top of this repository's file, keep every change made here since
2026-11-23 08:55 (for example the label "Archive summary") and record each kept difference
in the commit message.
5.4 FOR a file that must lose an excluded part THE SYSTEM SHALL copy it as it is in a port
commit and cut the part in the adaptation commit that follows at once, unless the excluded
part contains text from 4.5. In that case the cut SHALL be made before the commit.
5.5 AFTER each group `npm run typecheck`, `npm test`, `npm run check:public` and
`npm run validate:data` SHALL pass, and the result SHALL be one line in `docs/DEVLOG.md`.
5.6 No group SHALL change `.gitignore` to hide a file, and no group SHALL hide `/.kiro`.

## Requirement 6: `data/groups/daewoo.json` takes only what complies
**User story:** As the archive editor, I want the data file to keep one rule set, so that
nothing in it depends on which repository a field came from.

The teammate's file has the same ids as ours and 381 field changes. Each change is handled as
follows.

| Change in the teammate's file | Count | Decision | Rule |
|---|---|---|---|
| `sources[].quote` and `quote_hash` | 56 each (53 not null) | Not stored; 6 candidates wait for a match check | 6.1 |
| `sources[].retrieved_at`, `retrieved_basis` | 56 each | Not stored | 6.2 |
| `events[].sources[]` | 62 | Not stored; derived at load | 6.3 |
| `events[].verified` (all `true`) | 62 | Not stored | 6.4 |
| 14 event `excerpt` values on `sed-10444915` | 14 | Dropped | 6.5 |
| 1 `additionalSources` excerpt on `sed-10444915` | 1 | Dropped | 6.5 |
| 3 `crossChecks[].note` turned into quotes | 3 | Dropped | 6.5 |
| `meta.note` (old BigKinds sentence) | 1 | Dropped | 6.6 |

6.1 THE SYSTEM SHALL NOT store `sources[].quote` or `quote_hash`. Of the 53 quotes, 46 are
word for word an excerpt that an event of ours already carries, so storing them would keep a
second copy that can drift; one sits on the Yonhap wire story `sed-10444915` (rule 4.2); six
sit on English-edition Seoul Economic Daily sources that no event cites
(`en-2026-04-01-mirae-brands`, `en-2026-08-03-kg-mobility`, `en-2026-04-10-gm-korea`,
`en-2026-08-07-posco-holdings`, `en-2026-11-18-hyundai-card`, `en-2026-11-19-posco-intl`).
Those six (12 to 26 words each) are candidates for the public excerpt of a citation that has
none today. Each SHALL enter `daewoo.json` only after its excerpt is found word for word on the
page (rule 2) and within 30 words, and only as a citation `excerpt`, never as `quote`. The hash
is computed when needed (Requirement 7.3).
6.2 THE SYSTEM SHALL NOT store `retrieved_at` or `retrieved_basis`. All 56 dates are the
ledger's fetch date (2026-11-20) and the meaning of `retrieved_basis` is not confirmed. The
retrieval date belongs to the verification record.
6.3 THE SYSTEM SHALL build `events[].sources[]` as a derived view in the loader from
`sourceArticle` and `additionalSources`. The teammate's file has exactly one entry per
citation (62 events, 103 entries, 0 references to an unknown source), so nothing is lost.
6.4 THE SYSTEM SHALL NOT store `events[].verified`. In the teammate's rules `verified: true`
means the source page opened; rule 2 of `journalism-grounding.md` accepts only an excerpt
match ("일치"). Requirement 7 defines what is shown instead.
6.5 THE SYSTEM SHALL keep our own sentence (`wireSummary`) for every citation of a wire story
or another outlet, and SHALL NOT carry an excerpt on it. A Yonhap wire story carried by
sedaily.com counts as Yonhap's article.
6.6 THE SYSTEM SHALL keep this repository's `meta.note` and SHALL NOT take the teammate's.
6.7 `meta.editor` already holds the words "with Aside review" in this repository. THE SYSTEM
SHALL propose its removal as task 10, for the product owner's approval, and SHALL NOT edit it
before then.
6.8 AFTER the port `data/groups/daewoo.json` SHALL be byte-identical to its content before the
port, except for a change the product owner approved in task 10.
6.9 A new field in `lib/types.ts` SHALL be optional and SHALL NOT change how the current
`daewoo.json` loads.

## Requirement 7: Evidence labels follow rule 2
7.1 THE SYSTEM SHALL NOT show "opened" or "verified" for a source unless its verification
record says the excerpt matched ("일치").
7.2 WHILE `data/verification/sources.json` has no record for a source THE SYSTEM SHALL show
"Being verified" / "확인 중" for it, in the terminal, the inspector and every summary count.
7.3 WHERE a screen shows an excerpt hash (the `SOURCE` command) THE SYSTEM SHALL compute
`sha256` of the Unicode-NFC excerpt at run time, and SHALL show no hash for a citation without
an excerpt.
7.4 THE SYSTEM SHALL show a retrieval date only when the verification record holds one.
7.5 FOR a citation of a wire story or another outlet THE SYSTEM SHALL show the publisher, date,
original title, link and our own sentence, labelled "Archive summary" / "아카이브 요약", and
SHALL show no empty excerpt box.
7.6 The teammate's evidence counts ("sources opened") SHALL be computed from verification
records and SHALL read 0 until `verify:sources` has run.

## Requirement 8: The US corpus paths are cut, not faked
8.1 THE SYSTEM SHALL remove the `GO US` menu entry and the US comparison, and SHALL remove
lookup by ticker and by SEC CIK from `WHOIS`, `LINEAGE` and `SOURCE`. Lookup by name and
alias stays.
8.2 THE SYSTEM SHALL answer `GO US` and any ticker or CIK lookup like any unknown code, with
the help line, and the archivist-style answer for a question outside the archive stays
"This information is not recorded in the archive." / "아카이브에 기록되지 않은 정보입니다.".
8.3 THE SYSTEM SHALL NOT add an empty corpus file, a stub loader or a placeholder company.
8.4 The archive repository (`lib/archive/repo.ts`) SHALL NOT import any file under
`data/global/`.
8.5 The `country` field of a company MAY stay in the types as `'KR'` only if a ported file
needs it; if no ported file reads it, the adaptation commit removes it.

## Requirement 9: Terminal core and the 2400 bps terminal
9.1 THE SYSTEM SHALL port the 80×25 cell grid, the CP949 width rule, the ANSI-to-cell writer,
the parser, the commands, the session, the output stream and the VT renderer, so the web
screen and the BBS draw from the same session.
9.2 THE SYSTEM SHALL keep every command and alias that this repository's `engine.ts` answers
today (`LIST`/`LS`, `EVENT`/`EVENTS`, `READ`, `ASK`, `GAPS`, `LANG`, `COLOR`/`COLOUR`, `CRT`,
`CLS`/`CLEAR`, `MODERN`, `TRACE`, `HELP`, `BYE`/`QUIT`/`EXIT`) unless the product owner approves
removing one. A reading of the teammate's parser and engine finds all of these names; a test
SHALL check each one before the teammate's `engine.ts` replaces ours, and a command the
teammate's engine drops is listed in the port commit message.
9.3 THE SYSTEM SHALL start a session with the modem handshake and the 2400 bps stream, with
SKIP and FAST (key F2), and `BBS_FAST=1` for the BBS. This supersedes requirement 8 of spec 01
(`BAUD OFF` as the default) and the `BAUD` command of requirement 2.2; the product owner
confirms the supersession when approving this spec.
9.4 Each lookup SHALL finish within 300 ms with no loading indicator, as the teammate's
performance test measures.
9.5 A client smaller than 80×25 SHALL get a one-line notice to enlarge the window; the grid is
not re-wrapped (the teammate's note on requirement 4.4 of spec 01).
9.6 `WHOIS` SHALL show the year-by-year flow 1998 → 2026 (teammate requirement S8), without
the human-review verdict part (Requirement 17) and with the evidence labels of Requirement 7.
9.7 `TRACE 37` and `TRACE 41` print a list that the teammate builds from a private roster.
THE SYSTEM SHALL answer them with "This information is not recorded in the archive." until a
roster from an official record (the KFTC designation of April 1998) enters through spec 04.
Open question 8.

## Requirement 10: The web terminal renderer
10.1 THE SYSTEM SHALL NOT port the teammate's canvas renderer (`lib/terminal/render.ts`), the
canvas version of `components/Terminal1998.tsx` or its style rules, and SHALL NOT remove
`@xterm/xterm` and `@xterm/addon-fit`, until the product owner answers open question 1.
`tech.md` and `product.md` name xterm.js, and `product.md` says the byte stream is rendered
by a terminal emulator in the browser.
10.2 IF the answer is the canvas renderer THEN a task SHALL first amend `tech.md`,
`product.md` and the design of spec 01 (decisions D1 and D2) and SHALL then port the renderer,
remove the two `@xterm/*` packages and keep the CRT overlay, keyboard use and screen-reader
mode that `retro-ux-accessibility.md` requires.
10.3 IF the answer is to keep xterm.js THEN the web terminal SHALL receive the bytes of the
ported VT renderer, so that the browser, SSH and telnet show the same bytes, and the two
canvas-specific tests SHALL NOT be ported.
10.4 Groups 1 to 6 of the design SHALL NOT depend on the answer.

## Requirement 11: BBS refusals
11.1 THE SYSTEM SHALL NOT open an operating-system shell. The SSH `shell` request SHALL only
attach the BBS session; there is no path from the session to a process, a file or a command.
11.2 THE SYSTEM SHALL refuse `exec`, subsystem (SFTP and any other), `direct-tcpip` and
`tcpip-forward` forwarding, every global request, agent forwarding and X11 forwarding.
11.3 THE SYSTEM SHALL accept the guest login without a password for `none`, `password` and
`keyboard-interactive`, and SHALL bind to `127.0.0.1` unless `BBS_HOST` says otherwise.
Whether the BBS is reachable from the internet belongs to spec 06 (deployment), not here.
11.4 THE SYSTEM SHALL create the host key on first start in `.bbs/` (directory mode 700, key
mode 600) and SHALL NOT commit it; `.bbs/` stays in `.gitignore`.
11.5 THE SYSTEM SHALL test every refusal in 11.2 with a real `ssh2` client against the server
on `127.0.0.1`. Today the teammate's tests cover `exec` only; SFTP and forwarding refusals have
no test.
11.6 THE SYSTEM SHALL keep the telnet side to the options the ported filter uses (echo, suppress
go-ahead, window size) and SHALL drop every other negotiation. THE SYSTEM SHALL cap the length
of a telnet subnegotiation: in the teammate's `TelnetFilter` the buffer grows with every byte
until `IAC SE` arrives and has no limit (code reading, not run), so a client that never sends
the end marker can make it grow without bound. A test SHALL send an over-long subnegotiation
and check that memory stays bounded and the session survives or closes.

## Requirement 12: BBS limits and logging
**User story:** As the product owner, I want the BBS to be safe to expose later, so that
spec 06 only has to decide where, not whether it is safe.

12.1 THE SYSTEM SHALL refuse to start when it runs as root (user id 0) and SHALL print one line
that names the reason and exit with code 1. On a system without user ids (Windows) the check
is skipped and a comment in the code says so.
12.2 THE SYSTEM SHALL count a connection against the global limit when the TCP connection is
accepted, for SSH (before authentication) and telnet alike, and not at the shell request.
12.3 THE SYSTEM SHALL cap concurrent connections per client address and new connections per
client address per minute, and SHALL refuse the excess without opening a session.
12.4 THE SYSTEM SHALL close an SSH connection that has not reached the shell request within a
set time, and SHALL cap the number of connections that have not reached it.
12.5 THE SYSTEM SHALL end a session after a total time limit even when input keeps coming. The
existing 10-minute idle timeout and the 4,096 input bytes per second stay.
12.6 THE SYSTEM SHALL hold client addresses only in memory, only for the limits in 12.3, and
SHALL delete an entry when its last connection has closed and its minute window has passed.
The table has a fixed size; when full, the oldest entry is dropped.
12.7 THE SYSTEM SHALL NOT write a visitor's address, or a value derived from it, to the
console, a log, a file, an error message or the screen. The start-up lines print the bind
address and ports only. Socket errors are handled without printing the error text.
12.8 THE SYSTEM SHALL use the default numbers in the design, each marked for the product
owner's confirmation (open question 5).
12.9 A refused client SHALL see one fixed line ("Too many sessions. Try again later.") that
does not state which limit applied.

## Requirement 13: The MCP server and its dependencies
13.1 THE SYSTEM SHALL port `scripts/mcp/lineage-mcp.ts` with the tools `validate_lineage`,
`search_archive`, `trace_affiliate`, `list_gaps`, `check_i18n` and `run_terminal_command`, all
read-only, over public data only, and without the US corpus.
13.2 `validate_lineage` SHALL call the adapted validator (task 6) and SHALL return counts and
issue codes, never an excerpt.
13.3 THE SYSTEM SHALL add these dependencies and no others for the MCP server, each with its
version and reason:

| Package | Version | Kind | Why |
|---|---|---|---|
| `@modelcontextprotocol/sdk` | 1.32.2 (teammate: `^1.32.2`) | devDependency | Server and stdio transport that Kiro starts from `.kiro/settings/mcp.json` |
| `zod` | 4.6.7 (teammate: `^4.6.7`) | devDependency | Tool input schemas the SDK requires |

The SDK brings 92 more packages into the lockfile (among them `express` 5.3.0, `hono` 4.13.20
and `jose` 6.2.18), which the stdio server probably does not use. Open question 11 asks
whether to accept that cost. The SDK's lockfile entry names the MIT licence; the licence of
`zod` and of the 92 packages was not read.
13.4 Versions SHALL be pinned exactly, as `package.json` pins its other runtime packages.
13.5 IF open question 1 is answered "canvas renderer" THEN `@xterm/addon-fit` 0.10.0 and
`@xterm/xterm` 5.5.0 SHALL be removed in the same group that removes their last import.
13.6 `package-lock.json` SHALL be regenerated here by `npm install`, never copied, and the
change in the lockfile SHALL be listed in the commit message.
13.7 `.kiro/settings/mcp.json` SHALL list `run_terminal_command` in `autoApprove` only if the
product owner agrees (open question 11); the tool runs read-only terminal commands over
public data.
13.8 The ported server SHALL NOT read `ATLAS_PRIVATE_DIR`, `ATLAS_RESEARCH_DIR` or any path
outside the repository.

## Requirement 14: Tests
14.1 THE SYSTEM SHALL port 20 of the teammate's 36 test files, adapted: `tests/bbs/` (3),
`tests/terminal/` ansi, cp949, grid, ksc5601-boundary, parser, perf, render, stream, five
snapshot tests, `helpers.ts`, `perf-measure.ts` (15), `tests/tools/mcp.test.ts` and
`tests/data/validate.test.ts`. The render test follows open question 1.
14.2 THE SYSTEM SHALL NOT port: `tests/data/us-corpus.test.ts`, `tests/terminal/us.snap.test.ts`,
`tests/private/`, `tests/tools/review.test.ts`, `tests/tools/check-no-private.test.ts`,
`tests/graph/build.test.ts`, `tests/terminal/morph.test.ts` and the private fixture.
14.3 THE SYSTEM SHALL NOT copy any `.snap` file. All eight snapshots SHALL be regenerated
against the ported code and this repository's data, and a person SHALL read each snapshot diff
before it is committed.
14.4 Tests that embed live data values (`whois-lineage.snap.test.ts` names dates from the
data) SHALL read the value from `data/groups/daewoo.json` instead of writing it in the test.
14.5 No ported test file or snapshot SHALL contain text from the exclusion list. A test SHALL
check that the terminal output for the 15 events that cite `sed-10444915` (listed in the
design) shows the label "Archive summary" and no excerpt label.
14.6 A test that needs private data SHALL skip in public runs (`describe.skipIf`), and
`npm test` SHALL pass with no private folder configured. No test is planned that needs one
(Requirement 17).
14.7 `tests/bbs/server.test.ts` opens ports on `127.0.0.1` only, uses a temporary host key
folder and cleans up on exit. It makes no connection to any other host.
14.8 THE SYSTEM SHALL add tests for the new BBS rules: root guard, global and per-address
limits, pre-shell timeout, total session time, SFTP and forwarding refusal, and "no address
reaches any output" (Requirement 12.7).
14.9 *For any* sequence of connect and close events, the active count never exceeds the
global or per-address limit and returns to 0 when every connection has closed (property test).
14.10 *For any* event in `daewoo.json`, the derived `sources[]` equals `sourceArticle` followed by
`additionalSources`, and no entry of a wire story or another outlet carries an excerpt
(property test).
14.11 *For any* sequence of keys and window sizes, the SSH and telnet screens equal the web
session's screen (the teammate's parity property, ported).

## Requirement 15: Scripts, hooks and guards
15.1 THE SYSTEM SHALL port `scripts/validate-data.ts` as the base of spec 02 task 3.2, and SHALL
adapt it to this repository's rules: an excerpt on another outlet's citation is an error; an
excerpt over its limit (200 characters in Korean, 30 words in English) is an error; a citation
needs our sentence when it has no excerpt; references resolve. It SHALL NOT check `verified`,
`sources[]` or hashes stored in data, and SHALL NOT read `data/global/` or `ATLAS_PRIVATE_DIR`.
15.2 THE SYSTEM SHALL port `scripts/check-i18n.ts` (spec 02 task 8.1), `scripts/check-gitignore.mjs`,
`scripts/hooks/guard-gitignore.mjs` and `scripts/lib/kiro-ignore.mjs` (spec 04 task 8.2). They
contain no private name.
15.3 THE SYSTEM SHALL NOT port `scripts/check-no-private.mjs`, its test, the `check:private`
script or the `guard-private-research` hook. Its expression holds fragments of private folder
names, which this repository must not contain. `scripts/check-public-files.mjs`
(`npm run check:public`), whose private pattern list stays outside the repository, is the one
guard. A task SHALL read the teammate's expression locally and add any pattern that the guard
lacks to the private list (never to the repository).
15.4 THE SYSTEM SHALL NOT add the scripts `check:private`, `test:private`, `import:research`,
`migrate:sources` and `review`.
15.5 `verify:sources` and `build:cache` point at files that exist in neither repository; this
spec leaves them as they are. `scripts/verify-sources.ts` belongs to spec 02 task 2.4 and gates
the "verified" labels (Requirement 7).
15.6 Every hook target SHALL exist after the port and each hook entry SHALL be observed firing
once (spec 04 requirement 11.2) before a hook is named in the submission text.

## Requirement 16: Specs, hooks and steering
16.1 THE SYSTEM SHALL bring in from the teammate's spec 01 the Step 1 and Step 2 additions
S1, S2, S5, S6, S7 and S8 and the note on requirement 4.4, each as an addition to
`.kiro/specs/01-terminal-resurrection/`, edited as Requirements 8, 9 and 17 say. It SHALL NOT
bring in S3 (it defines `verified` as "opened"), S4 (private research) or the parts of S2.1 and
S8.3 that need private data.
16.2 THE SYSTEM SHALL bring in from the teammate's spec 01 `tasks.md` only the BBS and terminal
items that are completed here, ticked when their tasks here pass.
16.3 THE SYSTEM SHALL NOT bring in the teammate's changes to specs 02 and 03 that return to the
Seoul-Economic-Daily-only rule (requirements 4.1 and 4.2 and the excerpt line of spec 02, the
source-class wording of spec 03). The Step 2 additions G1 to G3 (graph and dashboard) wait for
open question 10.
16.4 THE SYSTEM SHALL bring in the hook `test-terminal-transports.json` (it runs the terminal
and BBS tests on save), keep this repository's `validate-lineage-json.json` (the teammate's
differs only in its description), and NOT bring in `guard-private-research.json` and
`validate-us-corpus.json`.
16.5 THE SYSTEM SHALL keep this repository's steering files unchanged, except where a task for
open question 1 amends `tech.md` and `product.md` with the product owner's approval. Each
difference in the teammate's steering files is an open question (12), not a merge.
16.6 THE SYSTEM SHALL NOT bring in the teammate's `journalism-grounding.md` section "Private
research material" or the sentence that `verified: true` means a page opened.

## Requirement 17: Private and personal material stays out
17.1 THE SYSTEM SHALL NOT port the private research tooling: `tools/import-research.ts`,
`tools/review.ts`, `app/api/private-archive/route.ts`, `lib/archive/private-load.server.ts`,
`lib/archive/client-private.ts`, the private part of `lib/archive/archive-types.ts`,
`tests/private/`, `vitest.private.config.ts` and the review-verdict code paths in the
terminal. Spec 04's ingest, with `ATLAS_RESEARCH_DIR`, is the only research path. Open
question 2.
17.2 Where a ported file imports a private type, an adaptation commit SHALL keep only the public
types the terminal needs (events and source documents) and SHALL delete the rest.
17.3 No personal e-mail address, real name or drive path SHALL enter this repository. The
teammate's personal address appears in a steering file, a document and the SEC collector's
request header, none of which is ported.
17.4 `npm run check:public` SHALL pass before every port commit and after every adaptation
commit.

## Requirement 18: Documents say what is true after the port
18.1 AFTER the port THE SYSTEM SHALL rewrite `docs/KIRO_USAGE.md` sections 2, 4, 5 and 8 and its
pre-publication text, and every line there and in `README.md` that says no automated tests
exist or that no SSH or telnet server exists.
18.2 THE SYSTEM SHALL change spec 04 requirement 10.1 to say that `scripts/check-public-files.mjs`
also checks file contents (local drive paths, home-folder paths, private file names, e-mail
addresses and the private list), and requirement 11.2 to the new count of hook entries.
18.3 THE SYSTEM SHALL update `docs/DEVLOG.md` for the MCP server (the line that says
`lineage-archive` has no implementation and is removed from `mcp.json` if not built by
2026-11-30) and record the port decisions of this spec.
18.4 These documents SHALL state only what the repository evidences, and SHALL say plainly
when the repository does not show how a file was written.

## Open questions for the product owner
Each has the recommended default; none blocks drafting. Tasks marked "needs answer" in
`tasks.md` wait for it.

1. **Web terminal renderer.** The teammate replaced xterm.js with a canvas renderer; `tech.md`
   and `product.md` still name xterm.js and a browser terminal emulator. *Default:* adopt the
   canvas renderer, amend `tech.md`, `product.md` and spec 01 design D1 and D2, and drop the two
   `@xterm/*` packages, because the ported tests and the KS C 5601 width rule are written for it.
   Until answered, group 7 does not start.
   Answer (2026-11-24): the canvas renderer is adopted. `tech.md`, `product.md` and spec 01
   design D1 and D2 are amended only when task group 7 runs, not now.
2. **Private research tooling.** Port the review and import tools, or leave them out?
   *Default:* leave out; use spec 04's `ATLAS_RESEARCH_DIR` as the one variable name.
   Answer (2026-11-24): default accepted.
3. **Stored or derived fields.** *Default:* store none of `quote`, `quote_hash`, `retrieved_at`,
   `retrieved_basis`, `sources[]`, `verified`; derive `sources[]` at load (Requirement 6).
   Answer (2026-11-24): default accepted.
4. **Verification labels.** Until `verify:sources` runs, every source reads "Being verified".
   *Default:* build `scripts/verify-sources.ts` (spec 02 task 2.4) before the demo, not in
   this spec.
   Answer (2026-11-24): default accepted.
5. **BBS default numbers.** *Default:* global 32; per address 4 concurrent and 10 new per
   minute; 16 connections that have not reached the shell; 30 s to reach the shell; 30-minute
   total session; 4,096 entries in the address table; IPv6 addresses grouped by /64.
   Answer (2026-11-24): default accepted as the starting numbers; the product owner confirms
   them at task 5.11.
6. **Root guard override.** *Default:* none; the BBS never starts as root, also in a container.
   Answer (2026-11-24): default accepted.
7. **US paths.** *Default:* cut `GO US` and ticker or CIK lookup (Requirement 8), no empty
   corpus.
   Answer (2026-11-24): default accepted.
8. **`TRACE 37` and `TRACE 41`.** *Default:* answer "not recorded" until a KFTC roster comes
   in through spec 04 as an official record.
   Answer (2026-11-24): default accepted.
9. **Commit shape.** *Default:* a verbatim port commit, then an adaptation commit by this
   repository's identity (Requirement 5.4). Alternative: one commit per group with the cuts
   included, authored by the teammate.
   Answer (2026-11-24): default accepted.
10. **Dashboard, graph and morph** (`components/Dashboard2026.tsx`, `components/dash/`,
    `components/MorphOverlay.tsx`, `lib/graph/`, spec 01 and 02 Step 2 additions). *Default:*
    not in this spec; one later spec after 05, with spec 06 reserved for deployment.
    Answer (2026-11-24, product owner): default accepted. The dashboard, graph and morph are ported in the next spec (spec 07; spec 06 stays deployment), started as soon as this spec's port is done, target 2026-11-28.
11. **MCP packages.** The SDK adds 92 packages. *Default:* accept the SDK and `zod`, pin
    exactly, and auto-approve `run_terminal_command` (read-only, public data). Alternative: a
    hand-written stdio server with no dependency.
    Answer (2026-11-24): default accepted.
12. **Teammate steering differences.** *Default:* none ported. They are:
    `journalism-grounding.md` (Seoul Economic Daily only; no excerpt-match rule, no private
    copy check, no 125-character re-check; adds the private-research section and "verified
    means opened"), `product.md` (every fact links to a Seoul Economic Daily article),
    `us-corpus-sources.md` (SEC corpus rules, personal address). Ours are newer and win.
    Answer (2026-11-24): default accepted.
13. **`docs/DEMO.md`, screenshots and the teammate's `DEVLOG`.** *Default:* write our own after
    the port; the teammate's files were not read in full.
    Answer (2026-11-24): default accepted.
14. **Teammate's consent.** Both repositories carry the MIT licence with the same holder.
    *Default:* the product owner confirms that the teammate agrees to the copies being
    committed here under this repository's licence.
    Answer (2026-11-24, corrected the same day): awaiting confirmation. The port proceeds with local commits; the teammate's reply (KakaoTalk) on consent and affiliation is recorded in `docs/DEVLOG.md` before anything is pushed.
15. **`meta.editor` text.** *Default:* approve task 10: remove "with Aside review" from
    `meta.editor` and the mentions of Aside in the source ledger.
    Answer (2026-11-24): default accepted; the new `meta.editor` text is confirmed at task 10.1.
16. **`PreToolUse` guard.** The teammate's private-research hook blocks a shell command (git
    add, commit) before it runs; ours warns after a file is saved. *Default:* keep ours; a
    blocking variant is a spec 04 change, not part of this port.
    Answer (2026-11-24): default accepted.

Confirmed with the approval (2026-11-24): the 2400 bps start supersedes requirement 8 of spec
01 and the `BAUD` command (Requirement 9.3).

## Decisions (2026-11-24, product owner)
1. `atlas-lineage` is the submission repository; the teammate repository is read-only, never a
   remote, never fetched, merged or cherry-picked. Files are copied in as new commits.
2. Ported commits are authored by `gkfla2020-bit` (id 248151274); the committer is this
   repository's identity.
3. Port: `backend/bbs`; the MCP server; the tests; the scripts and tools that hooks and specs
   call; the 2400 bps terminal; the related specs and hooks; `daewoo.json` additions only where
   they comply with the 2026-11-23 08:55 decision and the official-record rule.
4. Do not port: the BigKinds usage-basis sentence; the Yonhap excerpts and quotes; `meta.editor`
   "with Aside review"; the README's old rules; the SEC corpus and any other original-text
   corpus; the teammate's steering files.
5. Tests that need private data skip in public runs.
6. BBS: no operating-system shell; exec, SFTP and subsystems, forwarding, agent and X11
   refused; no run as root; caps on concurrent connections and session time; visitor addresses
   never written to application logs.
7. Every new npm dependency is listed with version and reason (Requirement 13.3).
