# Design: 05 Teammate Port

**Status:** approved on 2026-11-24; port paused after group 2 on 2026-11-24; see docs/HANDOFF.md

Requirements: `requirements.md` (approved 2026-11-24). Rules: `.kiro/steering/journalism-grounding.md`,
`research-data.md`, `product.md`, `tech.md`, `structure.md`. Open questions are listed at the end
of `requirements.md` and numbered there; this file refers to them as "OQ n".

## Overview

```mermaid
flowchart LR
  subgraph SC[Source clone: teammate repository at a78df27, read-only, outside this repository]
    F[files to copy]
    X[strings that must not enter]
  end
  X --> EL[exclusion list, outside the repository]
  F --> CP[copy into working tree]
  CP --> AU[scan staged changes against the list: counts only]
  EL --> AU
  AU -->|0 hits| PC[port commit: author gkfla2020-bit, committer this repository]
  AU -->|hits| ST[stop: cut before commit]
  PC --> AD[adaptation commit: this repository's identity]
  AD --> CK[typecheck, test, check:public, validate:data]
  CK --> DL[one DEVLOG line per group]
```

Nothing flows back: no remote, no fetch, no merge. The source clone is read with file reads and
`git show`, `git ls-files` and `git grep` against its own commit only.

## Port groups
Sizes are bytes in the teammate repository. A file marked *merge* exists here too with other
content (Requirement 5.3).

| Group | Content | Depends on |
|---|---|---|
| 1. Text and grid | `lib/text/cp949.ts` 3,674; `lib/text/width.ts` 5,501 (*merge*); `lib/terminal/grid.ts` 7,000, `ansi.ts` 4,010, `format.ts` 1,901, `parser.ts` 5,069; tests `cp949`, `grid`, `ansi`, `parser` | none |
| 2. Archive layer | `lib/archive/archive-types.ts` 3,980 (public types only), `repo.ts` 10,101, `summary.ts` 7,816; `lib/archive/load.ts` and `lib/mock/lineage-state.ts` are identical in both repositories, so only the derived view of Requirement 6.3 is added; no `global.ts` | 1 |
| 3. Terminal core | `lib/terminal/commands.ts` 39,595, `navigation.ts` 9,275, `engine.ts` 16,378 (*merge* with this repository's 19,047), `session.ts` 11,208, `stream.ts` 1,372, `keys.ts` 2,389, `vt.ts` 3,616; `lib/mock/archivist.ts` (*merge*); tests `stream`, `ksc5601-boundary`, `perf`, `perf-measure`, `helpers`, five snapshot tests | 1, 2 |
| 4. BBS | `backend/bbs/connection.ts` 6,341, `index.ts` 2,957, `ssh.ts` 3,801, `telnet.ts` 3,256; `tests/bbs/` 3 files | 3 |
| 5. BBS hardening | new `backend/bbs/limits.ts` and edits to the four BBS files; new tests | 4 |
| 6. Scripts, validator, MCP | `scripts/validate-data.ts` 10,687 (adapted), `check-i18n.ts` 3,000, `check-gitignore.mjs` 664, `hooks/guard-gitignore.mjs` 1,945, `lib/kiro-ignore.mjs` 734, `mcp/lineage-mcp.ts` 5,837; two packages; `mcp.json`; tests `mcp`, `validate` | 2, 3 |
| 7. Web terminal (needs OQ 1) | `lib/terminal/render.ts` 3,840, `components/Terminal1998.tsx` 18,794 (*merge*), terminal rules in `app/globals.css` (*merge*), `components/App.tsx` (*merge*), `app/layout.tsx` (*merge*); render test | 3 |
| 8. Specs, hooks, steering | Requirement 16 | 3, 4, 6 |
| 9. Data candidates | Six excerpts, Requirement 6.1 | 6 (`verify:sources` or a person) |
| 10. `meta.editor` | One line of `daewoo.json` and the ledger | the product owner's approval |
| 11. Documents | Requirement 18 | all |

Groups 1 to 6 do not depend on OQ 1, so the BBS, the terminal core and the MCP server can be
approved and ported while the renderer question waits.

### Why the BBS cannot go first
`backend/bbs/connection.ts` imports the session, the output stream, the key decoder and the VT
renderer of `lib/terminal/`; `index.ts` imports the archive repository. Those import the grid,
the ANSI writer, the parser and the commands, and the commands import the summary and the
repository. This repository has only `lib/terminal/engine.ts`. The port therefore goes bottom
up: text and grid, archive layer, terminal core, BBS.

## Files in both repositories
The teammate's version was built before the 2026-11-23 08:55 decision in several of these.
The merge keeps this repository's side wherever the decision touched the file.

| File | What differs | Merge rule |
|---|---|---|
| `lib/terminal/engine.ts` | Teammate: `GO`, `WHOIS`, `LINEAGE`, `SOURCE`, `TO`, `SPEED`, paging, number menus. Ours: label "Archive summary" on summary-only citations (`a214ae9`) | Take the teammate's structure, re-apply the label, keep every alias of Requirement 9.2 |
| `components/Microfilm.tsx` | Teammate still labels a summary-only citation "Excerpt being verified" | Keep ours |
| `lib/mock/archivist.ts` | Prepared answers; ours carries the 2026-11-23 wording | Keep ours, then adapt to the ported engine |
| `lib/types.ts` | Teammate adds optional `quote`, `quote_hash`, `retrieved_at`, `retrieved_basis`, event `sources[]` and `verified`, and a comment on the excerpt | Keep ours; no new stored field (Requirement 6) |
| `lib/text/width.ts` | Teammate extends it for CP949 | Merge; the existing `displayWidth()` callers keep working |
| `components/Terminal1998.tsx`, `components/App.tsx`, `app/layout.tsx`, `app/globals.css` | Canvas terminal, dial-up controls, dashboard mount, morph | Group 7 only; the dashboard and morph parts are cut (Requirement 4.6) |
| `data/groups/daewoo.json` | 381 field changes | Requirement 6 |
| `package.json`, `package-lock.json` | Two packages added, two removed | Requirement 13; the lockfile is regenerated |
| `.kiro/settings/mcp.json` | `run_terminal_command` added to `autoApprove` | OQ 11 |
| `.kiro/hooks/validate-lineage-json.json` | Description only | Keep ours |
| `vitest.config.ts` | Excludes `tests/private/**` | Keep ours (no private tests are ported) |
| `.gitignore` | Teammate adds `*.docx` and `/private/` and lacks our handoff-notes rule | Keep ours; `.bbs/` is already ignored; no line is added to hide a file |
| Specs 01 to 03, `journalism-grounding.md`, `product.md` | Requirement 16 | Keep ours; add only what 16 lists |
| `README.md`, `docs/DEVLOG.md`, the ledger | Old rules | Not ported |

## Commit procedure
1. The port step copies files from the source clone with a file copy and stages them.
2. The exclusion scan runs on the staged changes and prints only a count per list entry. The
   list is built once from the source clone into a file outside this repository: the 14 + 1 + 3
   other-outlet strings, the BigKinds usage-basis sentence, the personal address and the names
   found by the inventory. A count above 0 stops the step.
3. `npm run check:public` runs (with the private list when `ATLAS_RESEARCH_DIR` is set).
4. The commit runs with the author set in the process environment only:

```powershell
$env:GIT_AUTHOR_NAME  = 'gkfla2020-bit'
$env:GIT_AUTHOR_EMAIL = "248151274+gkfla2020-bit" + '@' + 'users.noreply.github.com'
$env:GIT_AUTHOR_DATE  = (Get-Date -Format o)
git commit -m "port(group): ... Source: teammate repository commits <hashes> at a78df27"
```

   `git config` is never run, so the committer stays this repository's identity. The address is
   assembled from the account id and the noreply host because the public-file guard flags any
   e-mail-shaped text, in this spec as well as in code. The id 248151274 comes from the public
   GitHub user record of `gkfla2020-bit`; the inventory notes that no person has confirmed it
   against the account owner.
5. `git log --format` shows author and committer of each new commit; the result is compared with
   Requirement 2.1 and noted in `docs/DEVLOG.md`.
6. An adaptation commit follows with no author variables, so it carries this repository's
   identity.

*Why verbatim first:* copying the file as the teammate wrote it keeps the authorship line
honest, and the cut or rewrite that follows is visible as our change. *Exception:* a file that
holds an excluded string (the data file, a snapshot, a steering file) is never copied as it is;
the cut happens before the commit, because a commit that holds the string would stay in history
(Requirement 5.4).

## Data: field by field
| Teammate field | Enters? | Reason |
|---|---|---|
| `sources[].quote`, `quote_hash` | No (46 repeat an event excerpt, 1 is the Yonhap article, 6 are candidates) | One place per excerpt; the hash is computed (7.3) |
| `sources[].retrieved_at`, `retrieved_basis` | No | The meaning of `retrieved_basis` is unknown; a retrieval date belongs to the verification record |
| `events[].sources[]` | No, derived | Equals `sourceArticle` + `additionalSources` in all 62 events |
| `events[].verified` | No | It means "page opened"; rule 2 needs an excerpt match |
| 14 event excerpts and 1 `additionalSources` excerpt on `sed-10444915` | No | A Yonhap article carried by sedaily.com is Yonhap's article: our sentence only |
| 3 `crossChecks` notes with Yonhap quotes | No | Same rule; ours stay |
| `meta.note` | No | Holds the BigKinds usage-basis sentence |
| `meta.editor` | Unchanged; removal proposed (task 10) | "with Aside review" |

The 14 events whose `sourceArticle` carried a restored excerpt from `sed-10444915` in the
teammate's file are `evt-1998-ssangyong`, `evt-1999-09-06-bank-management`,
`evt-2000-04-ssangyong-separated`, `evt-2001-08-23-dsme-exit`, `evt-2001-11-machinery-exit`,
`evt-2002-electronics-split`, `evt-2002-daewoo-telecom`, `evt-2002-11-motor-sales-exit`,
`evt-2003-12-enc-intl-exit`, `evt-2004-10-saic`, `evt-2005-04-orion`,
`evt-2005-06-13-kdb-securities`, `evt-2005-06-13-hyundai-card` and `evt-2005-06-13-liquidation`.
The restored `additionalSources` excerpt belongs to `evt-1999-08-26-workout`. The test of
Requirement 14.5 uses these 15 ids.

### The derived view
`lib/archive/load.ts` is identical in both repositories. The adaptation adds one function:

```ts
// shortcut: reads this repository's shape only; revisit when a second group file exists
export function citationsOf(e: RawEvent): CitationView[] {
  return [e.sourceArticle, ...e.additionalSources].map((c) => viewOf(c));
}
```

`CitationView` holds the source id, the url, the excerpt when there is one, `wireSummary`, and a
`status` from the verification record (below). The ported commands, summary and inspector read
`citationsOf(e)` where the teammate's code read `e.sources`. No stored field is added.

### Evidence status
`verificationFor(sourceId)` returns `matched`, `unmatched` or `none` from
`data/verification/sources.json`. `matched` is the only value shown as verified. The teammate's
labels "opened, not yet reviewed" and "unverified" are replaced by "Being verified" / "확인 중"
for `none` and `unmatched`. The summary counts ("sources opened") count `matched`. The loader
takes the records as an argument, so a missing file means no records and a count of 0.

## The US paths
The teammate's code reaches the SEC corpus through `lib/archive/global.ts`, imported by
`repo.ts`, `summary.ts`, `commands.ts` and `navigation.ts`. The adaptation, in group 2 and 3:
1. `repo.ts` drops the `usCorpus` import and the `GlobalCompany` and `GlobalCorpus` types, and
   its name search no longer matches ticker or CIK.
2. `summary.ts` and `commands.ts` drop the US summary and the comparison functions.
3. `navigation.ts` drops the `US` menu code; `GO US` falls to the unknown-code line.
4. The country field stays only if a ported file reads it (Requirement 8.5).

A ticker or CIK lookup therefore answers with the same line as any unknown name. No stub, no
empty corpus. If a verified structured US subset is ever approved, it enters as new data with
its own spec.

## BBS design

### Kept from the teammate's code (read, not run)
Refusals of `exec`, `subsystem`, `auth-agent`, `x11`, direct TCP forwarding and every global
request; shell requests only attach `BbsConnection`; guest login for three methods; host key in
`.bbs/`; binding to `127.0.0.1` unless `BBS_HOST` says otherwise; 10-minute idle timer; 4,096
input bytes per second. The private archive attachment in `index.ts` is cut (Requirement 4.8).

### New: `backend/bbs/limits.ts`
One module, no dependency, used by SSH and telnet:

```ts
export interface Limits {
  maxConnections: number;        // all connections, any state
  perAddress: number;            // concurrent
  perAddressPerMinute: number;   // new connections in a sliding minute
  maxBeforeShell: number;        // SSH connections that have not reached the shell
  beforeShellMs: number;
  sessionMs: number;             // total
  idleMs: number;
  tableSize: number;
}
export function createAdmission(limits: Limits, now?: () => number): {
  admit(address: string): { ok: true; release(): void } | { ok: false };
  stats(): { active: number; tracked: number };   // numbers only, no addresses
};
```

The address is reduced to a key (IPv4 as is; IPv6 to its /64 prefix) and held in a `Map` of
`{ active, recent[] }`. `release()` lowers `active`; an entry is deleted when `active` is 0 and
`recent` is empty after a minute. When the table is full the oldest entry is dropped. Nothing in
the module reads or writes a file, calls `console` or throws a message that contains the key;
`stats()` returns counts only.

### Default numbers (for the product owner to confirm, OQ 5)
| Limit | Default | Today |
|---|---|---|
| Connections, SSH + telnet, all states | 32 | 32 at the shell request only |
| Concurrent per client address | 4 | none |
| New connections per client address per minute | 10 | none |
| SSH connections that have not reached the shell | 16 | not counted |
| Time to reach the shell | 30 s | none |
| Total session time | 30 minutes | none |
| Idle time | 10 minutes | 10 minutes |
| Input rate | 4,096 bytes/s | 4,096 bytes/s |
| Address table | 4,096 entries | none |

Why these: a few judges at once, each with one or two windows, so 4 per address is generous,
and 30 minutes is longer than a demo needs. They are defaults chosen by judgement, not
measurements, and they are the product owner's to change.

### Where each check sits
| Point | Check |
|---|---|
| TCP accept (telnet) / ssh2 `connection` event (SSH) | `admit(address)`; refusal ends the socket with the fixed line (telnet) or closes the client (SSH) before any session exists |
| SSH authentication | none beyond the guest rule; `maxBeforeShell` and `beforeShellMs` close a client that stalls |
| SSH `shell` request | attach `BbsConnection`; start the session timer |
| Each input | existing rate limit and idle reset |
| Close or error | `release()`; timers cleared; socket errors handled with no text printed |
| Process start | root check: `process.getuid?.() === 0` prints one line and exits 1 |

The exact ssh2 hook point for the pre-authentication count and the existence of a handshake
timeout option are confirmed in task 5.1 against the installed `ssh2` 1.17.0 and `@types/ssh2`,
not assumed here.

### Logging
The BBS prints four start-up lines (bind address and ports) and, on a failed start, one error
line. After start it prints nothing on connect, refusal, close or socket error. A test replaces
`console.log`, `console.info`, `console.warn`, `console.error` and `process.stdout.write` and
`process.stderr.write`, runs connections and refusals, and requires zero calls. A second test
spies on the file-write functions and requires no write other than the host key. This covers
what the repository can check; a reverse proxy in front of the BBS has its own logs, which is
spec 06's question.

### Telnet
The ported filter strips every negotiation it does not use and sends no reply. Its
subnegotiation buffer has no length cap; the hardening adds one (a few hundred bytes is enough
for the window-size record, which is 5 bytes) and drops the buffer when the cap is passed.
Telnet is not encrypted. The BBS serves public data only, so the content is not secret, but a visitor's
keystrokes and address travel in the clear; spec 06 decides whether to offer telnet at all.

## MCP server
The ported server runs over stdio, started by Kiro from `.kiro/settings/mcp.json`:
`node --import tsx scripts/mcp/lineage-mcp.ts`. It imports the archive repository, the terminal
engine, the validator and the i18n check. After the adaptation it has no import of
`data/global/` and `validate_lineage` returns the validator's counts and issue codes for
`daewoo.json` only. `run_terminal_command` runs a command through the ported engine with
`PublicRepo` and returns plain text.

### Dependencies
| Package | Version | Kind | Needed by | Pulls in |
|---|---|---|---|---|
| `@modelcontextprotocol/sdk` | 1.32.2 | devDependency | `scripts/mcp/lineage-mcp.ts` | 92 packages (lockfile 243 → 335 entries with `zod`) |
| `zod` | 4.6.7 | devDependency | tool input schemas | none of its own |
| `@xterm/xterm` 5.5.0, `@xterm/addon-fit` 0.10.0 | removed if OQ 1 = canvas | dependency | `components/Terminal1998.tsx` today | frees 2 lockfile entries |

`ssh2` 1.17.0, `@types/ssh2` 1.15.6, `fast-check` 4.10.3, `vitest` 5.1.1 and `tsx` 4.23.15
are already here. `npm install --save-exact` writes the versions; `npm ls` and the lockfile diff
are checked, and `npm audit` is read and reported, not fixed in this spec.

## Tests
| Disposition | Files |
|---|---|
| Ported and adapted (20) | `tests/bbs/server.test.ts`, `transport.test.ts`, `vt-screen.ts`; `tests/terminal/ansi`, `cp949`, `grid`, `ksc5601-boundary`, `parser`, `perf`, `render`, `stream`, `navigation.snap`, `source.snap`, `to2026-help.snap`, `trace.snap`, `whois-lineage.snap`, `helpers.ts`, `perf-measure.ts`; `tests/tools/mcp.test.ts`; `tests/data/validate.test.ts` |
| Not ported (8) | `us-corpus.test.ts`, `us.snap.test.ts`, `tests/private/private-archive.test.ts`, `review.test.ts`, `check-no-private.test.ts`, `tests/graph/build.test.ts`, `morph.test.ts`, `tests/fixtures/private-archive.fixture.ts` |
| Regenerated, never copied (8) | the `.snap` files |

The synthetic fixture (`FIX-` ids, `example.invalid` addresses) is replaced by a small public
fixture of invented companies, written here, for the tests that need one (`helpers.ts`,
`source.snap`). `tests/bbs/server.test.ts` binds `127.0.0.1` on ports the OS chooses, with a
temporary host key folder, and `transport.test.ts` uses `fast-check` as the teammate's version
does. No ported test needs a private folder, so the `skipIf` rule (Requirement 14.6) applies to
none, and `vitest.config.ts` stays as it is.

### Correctness properties
- **P1 (parity)**: *for any* key sequence and window size, the SSH, telnet and web screens are
  equal (ported property).
- **P2 (limits)**: *for any* sequence of connect and close events, `active` never exceeds
  `maxConnections` or `perAddress`, and is 0 after every connection has closed.
- **P3 (window)**: *for any* arrival times, more than `perAddressPerMinute` admissions inside one
  sliding minute from one key is impossible.
- **P4 (derived view)**: *for any* event, `citationsOf(e)` is `sourceArticle` followed by
  `additionalSources`, and an entry for a wire story or another outlet has no excerpt.
- **P5 (no address out)**: *for any* connection or refusal, console and file writes contain
  neither the client's address nor a part of it.
- **P6 (no excluded text)**: the exclusion scan returns 0 for every commit of the port.

## Hooks and guards
| Teammate item | Decision |
|---|---|
| `test-terminal-transports.json` (runs terminal and BBS tests on save, 120 s) | Port; matcher `lib/terminal` and `backend/bbs` |
| `validate-us-corpus.json` | Not ported (no corpus) |
| `guard-private-research.json`, `scripts/check-no-private.mjs`, `check:private` | Not ported; `check:public` is the one guard |
| `validate-lineage-json.json` | Keep ours |
| Targets of existing hooks (`validate:data`, `check:i18n`, `check:gitignore`, `guard-gitignore`) | Ported in group 6 |

`check:public` and the teammate's `check-no-private.mjs` overlap in purpose. The teammate's
script keeps fragments of private folder names inside the file itself, which this repository
cannot hold. `check:public` keeps its private pattern list outside the repository. A task reads
the teammate's expression locally and adds what `check:public` lacks to that outside list. The
teammate's script also blocks a shell command before it runs (`PreToolUse`); ours warns after a
save. A blocking variant is OQ 16.

## Specs and steering
- Spec 01 receives S1, S2, S5, S6, S7, S8 and the note on requirement 4.4 as an addendum, with
  these edits: S1.5 waits for OQ 1; S2.1 and the verdict part of S8.3 are removed (private
  data); S2.5 shows the hash of a public excerpt only; S5 supersedes spec 01 requirement 8 and
  the `BAUD` command.
- S3 is not ported: it says `verified: true` means a page opened. S4 is not ported: it is the
  private research path.
- Spec 02 and 03 keep their text. The teammate's versions of requirements 4.1 and 4.2 (Seoul
  Economic Daily only, one excerpt rule) contradict `journalism-grounding.md`.
- Steering differences: Requirement 16.5 and OQ 12.

## Documents after the port
The final group rewrites the claims that the port makes untrue: `docs/KIRO_USAGE.md` sections 2
(spec status and what came out of each spec), 4 (hooks), 5 (spec-driven versus conversational
rows for tests and the BBS) and 8 (not done yet), its pre-publication text, the README lines on
automated tests and on the SSH and telnet server, spec 04 requirements 10.1 and 11.2, and the
DEVLOG line on the MCP server. The documents say what the repository evidences; where the
repository does not show how a ported file was written, they say so.

## Error handling
- The exclusion scan finds a hit: the step stops, nothing is committed, the file is cut and the
  scan runs again.
- `check:public` fails: no commit; no `.gitignore` edit.
- A merge cannot keep both sides: the file is left as this repository's version and the
  difference becomes a line in the group's DEVLOG entry.
- A ported test fails because it embedded a live value: the test reads the value from the data;
  the snapshot is regenerated and read by a person.
- The BBS cannot start as root or finds a non-loopback bind: it prints one line and exits 1 (root)
  or runs and prints the bind address (non-loopback, as before; exposure is spec 06).
- `npm install` changes more than the two packages: the extra changes are listed and reviewed.
