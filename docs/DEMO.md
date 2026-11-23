# Dial-in demo (SSH and telnet)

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
