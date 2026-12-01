# Demo paths

The web first screen starts with the connect screen: a black modem screen (`ATZ`, `OK`, `ATDT 1998`) with an **Enter the archive** button. A key, click or tap plays the connect sound for about 7 seconds and ends with `CONNECT 2400`; with no input it goes in without sound after 2 seconds. Any key skips the sound, it plays once per browser tab session, and `?prologue=0` opens the terminal directly (automated browsers skip it by default; `?prologue=connect` always shows it). The SSH and telnet dial-in below keeps its own text intro.
Record every demo and the video from the production build (`npm run build` and `npm start`),
which shows public data only. A development server connected to private research shows
research record IDs and must not be filmed.

## 30-second web path (no login)

1. Open https://al.sedaily.ai/ (or http://127.0.0.1:3998 from the production build) and press a key at
   the connect screen. The terminal is the 1998 terminal on a desk: a 4:3 monitor whose screen carries
   a status line on row 1 and the function keys on row 25. Press the keys on the keyboard or click
   them on row 25. (`?term=2` brings back the 1998 gate with web F-key buttons, `?term=1` the earlier
   frame with the case banner.)
2. `F4 Trace` → the terminal runs `PATH Daewoo International`: the trading arm's events in
   Seoul Economic Daily articles, in date order, ending with the 2026 status.
3. A number → the article's full text in the terminal (`FULL <source id>`). A Yonhap step shows our
   own summary. `READ <no>` opens the same source in the microfilm reader.
4. `GO US` → 10 selected U.S. case studies, labelled by event. `SOURCE` on a filing shows the
   fiscal year and the filing date apart (`FY1998 10-K · filed …`, `8-K · report date … · filed …`).
5. `WHOIS Apple` → `TO 2026` → the graph opens with Apple selected.

## 3-minute judge path (web, no login)

The whole story in one line of clicks. Visitors see the 2026 3D world (VER 5) only; the `VER 1-5`
switch appears when `?ver=1|2|3|4|5` is in the address (#146). The terminal switch stays
hidden unless `?term=1|2|3` is in the address.

| Step | Click | What it proves |
|---|---|---|
| 1 | Open the site → `F3 Articles` → `1` | Daewoo in Seoul Economic Daily articles; the number prints the article's full text inside the 80×25 terminal (articles stay in the terminal, decision of 2026-11-30) |
| 2 | `F5 2026` | `ATH0 → NO CARRIER → ATDT 2026`, then the 3D world (VER 5) plays the story by itself from 1998. A visitor who read `STORY` up to its line drop (1999-08-26, `NO CARRIER`) gets it from chapter 5 instead (`CONNECT 2026 · continuing from 2000`) |
| 3 | Let it play, or `→` | Eleven chapters, 1998 → 2026, one recorded event each. The camera flies on an arc and holds each shot with a slow orbit and push-in. Time runs to the chapter's year and the camera rises from the 1998 chamber to today's groups; the card shows date, title and source, the record panel opens beside it. `Open the article` reads it in the microfilm reader; Esc returns to the paused story |
| 4 | After chapter 11 | The answer: the terminal's own question ("In 1999 it was said to be over. Where did its pieces go?") and the four states counted from the 18 paths |
| 5 | `Hang up (BYE)` | Back in the terminal: `NO CARRIER`, the last line of the story |
| 6 | Any piece → `Graph and all sources` → pick an event | The explorer: the checked event's sources and status first, the gaps, and the microfilm reader (PR #145) |
| 7 | Optional: `2026 NOW` → `▶ Watch the story` → `From 1998`, or `Index`, or `?ver=1-4` | The whole story from 1998, or free exploring and the earlier designs |

## Video 0:45–1:15: spec and Crew → a real block → the screen result once

All three steps are real and can be rerun.

| Time | Show | Command or file |
|---|---|---|
| 0:45–0:55 | The rule as written for the agent: the spec and steering it works from | `.kiro/steering/journalism-grounding.md` (other outlets: our sentence only; no fact without a source), `.kiro/specs/04-terminal-to-dashboard-continuity/requirements.md`; the Kiro Crew session log for the same rule |
| 0:55–1:05 | The block: a pasted Yonhap excerpt and an invented, unsourced event are both refused | `npx tsx scripts/demo-blocked.ts` prints `1. Yonhap excerpt pasted into evt-1998-ssangyong: BLOCKED (wire-excerpt)` and `2. event without a source: BLOCKED (no-sources)`; the same check runs from the hook `.kiro/hooks/validate-lineage-json.json` (`npm run validate:data`) when `data/groups/daewoo.json` is saved. The data file is not changed |
| 1:05–1:15 | The screen result, once | In the terminal: `READ 6` (1993-03-22, a Yonhap story) → the microfilm reader shows "Archive summary (our sentence, not article text): A Yonhap story carried by Seoul Economic Daily on 13 June 2005 says …" instead of the Yonhap text |

For an out-of-archive question, the terminal `ASK` answers from the rules only (no model) and says
what the records do not cover, which is the hallucination guard on screen. The web panel "Ask the
archive" calls `/api/ask`: a pre-computed answer for a representative question, otherwise a
language model (Amazon Bedrock) that may word only the archive's own sentences behind a citation
check, and the rule-based answer when the daily budget or the rate limit is reached.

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
