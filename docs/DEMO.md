# Demo paths

The web first screen opens without the modem intro; the SSH and telnet dial-in below keeps it.
Record every demo and the video from the production build (`npm run build` and `npm start`),
which shows public data only. A development server connected to private research shows
research record IDs and must not be filmed.

## 30-second web path (no login)

1. Open http://127.0.0.1:3998. The first screen shows `Enron · Chapter 11, 2001` and
   `Daewoo affiliates · creditor workout, 1999` side by side; there is no modem intro.
2. `Trace Daewoo` → `Trading arm spun off in 2000 → POSCO International` with four steps from the
   data, each with source IDs, and two follow-up articles from the en.sedaily.com sitemap.
3. A source button → the microfilm reader → `Open original article`.
4. `GO US` → 10 selected U.S. case studies, labelled by event. `SOURCE` on a filing shows the
   fiscal year and the filing date apart (`FY1998 10-K · filed …`, `8-K · report date … · filed …`).
5. `WHOIS Apple` → `TO 2026` → the graph opens with Apple selected.

## Video 0:45–1:15: spec and Crew → a real block → the screen result once

All three steps are real and can be rerun.

| Time | Show | Command or file |
|---|---|---|
| 0:45–0:55 | The rule as written for the agent: the spec and steering it works from | `.kiro/steering/journalism-grounding.md` (other outlets: our sentence only; no fact without a source), `.kiro/specs/04-terminal-to-dashboard-continuity/requirements.md`; the Kiro Crew session log for the same rule |
| 0:55–1:05 | The block: a pasted Yonhap excerpt and an invented, unsourced event are both refused | `npx tsx scripts/demo-blocked.ts` prints `1. Yonhap excerpt pasted into evt-1998-ssangyong: BLOCKED (wire-excerpt)` and `2. event without a source: BLOCKED (no-sources)`; the same check runs from the hook `.kiro/hooks/validate-lineage-json.json` (`npm run validate:data`) when `data/groups/daewoo.json` is saved. The data file is not changed |
| 1:05–1:15 | The screen result, once | In the terminal: `READ 6` (1993-03-22, a Yonhap story) → the microfilm reader shows "Archive summary (our sentence, not article text): A Yonhap story carried by Seoul Economic Daily on 13 June 2005 says …" instead of the Yonhap text |

For an out-of-archive question, `ASK` answers with the fixed reply of the prepared archivist
(no live model), which is the hallucination guard on screen.

## Dial-in demo (SSH and telnet)

The 1998 terminal is not only a web page. The same session (80×25 grid, CP949 widths, 2400 bps
streaming, GO menu, pager) runs on a real BBS server.

```sh
npm run bbs
# ATLAS Lineage BBS on 127.0.0.1
#   ssh -p 1998 guest@127.0.0.1
#   telnet 127.0.0.1 2323
```

- SSH: any standard client, user `guest`, no password. Shell only; `exec`, SFTP, agent and port
  forwarding are refused, so no operating-system shell is ever reachable.
- Telnet: the server negotiates `WILL ECHO`, `WILL SGA` and `DO NAWS` and strips negotiation bytes.
  On macOS without a telnet client, `nc 127.0.0.1 2323` works.
- Keys: F2 toggles 2400 bps / FAST, any key during output shows the rest, PgUp/PgDn scroll back,
  ↑/↓ recall history, `BYE` hangs up (`NO CARRIER`).
- The host key is generated on first start in `.bbs/` (mode 600, never committed).
- `TO 2026` needs a browser; the BBS prints the web address instead.

## Transcript (2026-11-23, macOS OpenSSH, FAST mode, colours stripped)

```
$ ssh -p 1998 guest@127.0.0.1
ATZ
OK
ATDT 1998
CONNECT 2400
 ... ATLAS LINEAGE banner ...
 ATLAS LINEAGE :: MAIN MENU
   1. Daewoo Group 1998: the 37 affiliates          GO DAEWOO
   ...
ATLAS> WHOIS 대우조선해양
 WHOIS :: Daewoo Shipbuilding & Marine Engineering (DSME)
   SUMMARY  owner changes 2 | 25y (1998-2023) | fate sold | sources ...
  2026        Hanwha Ocean / Hanwha Group
ATLAS> BYE
 NO CARRIER
Connection to 127.0.0.1 closed.

$ ssh -p 1998 guest@127.0.0.1 'ls /'
exec request failed on channel 0
```

## How parity is tested

`tests/bbs/transport.test.ts` renders the grid through the VT renderer after every command,
replays the bytes into a small VT screen model and checks the remote screen equals the web grid
cell for cell (fast-check property over random input). `tests/bbs/server.test.ts` starts the real
servers on random ports and connects with an `ssh2` client and a raw TCP socket.
