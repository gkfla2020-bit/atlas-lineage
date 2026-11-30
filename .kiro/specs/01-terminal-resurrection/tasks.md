# Tasks: 01 Terminal Resurrection

- [ ] 1. Text helpers
  - [ ] 1.1 `lib/text/width.ts`: `displayWidth()` and `wrapToWidth()` (Hangul/CJK = 2 columns, combining marks = 0)
  - _Requirements: 3.3, 4.4_
- [ ] 2. Parser
  - [ ] 2.1 `lib/terminal/parser.ts` with aliases (English and Korean) and closest-command suggestion
  - [ ] 2.2 Write property test for **Property 4** (parser is total) — `tests/properties/p4-terminal-parser.test.ts`
  - _Requirements: 2.1–2.5_
- [ ] 3. Commands and renderer
  - [ ] 3.1 `lib/terminal/commands.ts`: LIST, TRACE, YEAR, EVENT(S), OPEN, ASK, GAPS, SOURCES, LANG, COLOR, SCAN, BAUD, CLEAR, ABOUT, MODE, BYE, HELP
  - [ ] 3.2 `lib/terminal/ansi.ts`: blocks → ANSI with amber/green themes and `COLOR OFF`
  - [ ] 3.3 Banner (ANSI art, modem CONNECT line) in en/ko
  - _Requirements: 2.2, 2.6, 5.1–5.3, 6.5, 7.1, 7.2_
- [ ] 4. Session (line discipline)
  - [ ] 4.1 `lib/terminal/session.ts`: echo, Backspace, history, Tab completion, Ctrl-C/L/U, pacing (BAUD)
  - [ ] 4.2 Write property test for **Property 4b** (session never crashes, width respected)
  - _Requirements: 3.1–3.4, 8.1, 8.2_
- [ ] 5. BBS server
  - [ ] 5.1 `backend/bbs/telnet.ts`: IAC negotiation (ECHO, SGA, NAWS), CR handling
  - [ ] 5.2 `backend/bbs/ssh.ts`: guest auth, pty/shell only, refuse exec/subsystem/forwarding, host key in `.bbs/`
  - [ ] 5.3 `backend/bbs/index.ts`: loopback bind, limits (32 sessions, 10-minute idle, 4 KB/s input)
  - [ ] 5.4 Write property test for **Property 6** (transport parity) and integration tests for SSH and telnet
  - _Requirements: 4.1–4.8_
- [ ] 6. Web terminal and mode switch
  - [ ] 6.1 `components/terminal/WebTerminal.tsx` (xterm.js, screen-reader toggle)
  - [ ] 6.2 CRT overlay: scanlines (low, toggle), flicker off and reduced-motion aware
  - [ ] 6.3 Top bar mode switch; URL state `?mode=&lang=`
  - _Requirements: 1.1–1.4, 6.1–6.4_
- [ ] 7. Demo check
  - [x] 7.1 Run `npm run bbs` and connect with OpenSSH (macOS `ssh`, 2026-11-23) and a raw TCP client; transcript in `docs/DEMO.md`
  - [ ] 7.2 (Needs approval) Decide whether and where to expose the SSH port publicly for judges — agenda issue #1 (2026-11-23)

## Step 1 (2026-11-23) — grid engine and main commands

- [x] S1. Source-site access check (robots.txt, terms; no article bodies fetched) — `docs/source-access-check.md`
- [x] S2. Merge the handoff mockup history into this repository (local commits only, no push)
- [x] S3. Private-research leak guard: `scripts/check-no-private.mjs`, hook `guard-private-research.json`, local pre-commit — _S4_
- [x] S4. CP949 width (`lib/text/cp949.ts`) — _S1.2_
- [x] S5. 80×25 grid with 500-line scrollback (`lib/terminal/grid.ts`) — _S1.1, S1.3, S1.4_
- [x] S6. ANSI → cell attributes (`lib/terminal/ansi.ts`)
- [x] S7. Command parser (`lib/terminal/parser.ts`), property test: never throws
- [x] S8. `sources[]`/`verified` on every event (`scripts/migrate-sources.ts`), validator (`scripts/validate-data.ts`), private import (`tools/import-research.ts`) — _S3_
- [x] S9. Archive repo: public + local-only private (`lib/archive/repo.ts`)
- [x] S10–S13. TRACE / WHOIS / LINEAGE / SOURCE / TO 2026 / HELP (`lib/terminal/commands.ts`) — _S2_
- [x] S14. Canvas renderer, xterm.js removed (`components/Terminal1998.tsx`, `lib/terminal/render.ts`) — _S1.5_
- [x] S15. Response-time test (`tests/terminal/perf.test.ts`) — _S2.7_
- [x] S16. Private snapshot tests, snapshots stored outside the repo (`vitest.private.config.ts`)
- [ ] Step 2. Content review of research events; industry and breakup columns for the 37 rows
- [ ] Step 3. 2026 graph view and the 4-second grid-to-graph transition

## Step 2 (2026-11-23) — dial-up identity, US comparison, 2026 dashboard

- [x] T1. Output queue at 2400 bps, GO/number menus, [N]/[P]/[Q] pager, summary header, entity/business tags (`lib/terminal/session.ts`, `navigation.ts`, `lib/archive/summary.ts`) — _S5–S7_
- [x] T2. Canvas terminal wired to the queue: handshake, SKIP/FAST toggle + F2 (remembered), pre-DART header (`components/Terminal1998.tsx`, `lib/terminal/stream.ts`) — _S5_
- [x] T3. KS C 5601 wide-glyph boundaries under streaming, paging and input (`tests/terminal/ksc5601-boundary.test.ts`) — _S1.3, S6.3_
- [x] T4–T5. US corpus from SEC EDGAR: collector, 10 companies, validator (`tools/collect-sec.ts`, `data/global/us-corpus.json`) — steering `us-corpus-sources.md`
- [x] T6. US companies in WHOIS/LINEAGE/SOURCE; GO US comparison — _S7_
- [x] T7. Graph data layer (`lib/graph/build.ts`, `inspector.ts`) — spec 02 Step 2
- [x] T8. Dark dashboard (`components/Dashboard2026.tsx`, `components/dash/*`) — spec 02 Step 2
- [x] T9. TO 2026 morph (`lib/terminal/morph.ts`, `components/MorphOverlay.tsx`) — spec 02 Step 2
- [x] T10. Real SSH (1998) and telnet (2323) BBS on the same session (`backend/bbs/*`, `lib/terminal/vt.ts`, `keys.ts`); transport-parity property test and live ssh2/TCP tests (`tests/bbs/*`) — _Requirement 4_
- [x] T11. MCP server `lineage-archive` (`scripts/mcp/lineage-mcp.ts`), public data only
- [x] T12. Human review ledger (`tools/review.ts`, private folder only); verdict labels in terminal and dashboard
- [x] T13. WHOIS year-by-year flow (`lib/terminal/commands.ts`, `affiliateSteps()` in `lib/archive/summary.ts`); BBS pager input fix (`backend/bbs/connection.ts`) — _S8_
- [ ] Next. Teammate content review of research events (human, `npm run review`; reviewer not assigned yet); decide whether to expose the BBS beyond loopback (7.2, agenda issue #1)
