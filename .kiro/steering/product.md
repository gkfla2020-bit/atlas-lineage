---
inclusion: always
---

# Product: ATLAS Lineage — 1998 Terminal

## One sentence
A grounded archive that shows where the pieces of a vanished Korean conglomerate went,
explorable through a working 1998-style terminal (web, SSH and telnet) and a modern
lineage graph, where every fact links to a verified source: a Seoul Economic Daily article,
an article by a BigKinds-listed news outlet or an official record (see
`journalism-grounding.md` rule 1).

## Who it is for
- Foreign investors and analysts who see today's Hanwha Ocean or Mirae Asset Securities
  but cannot trace them back to the Daewoo Group that broke up in 1999.
- Readers of Seoul Economic Daily's ATLAS (https://en.sedaily.com/atlas), which maps the
  102 business groups that exist today. Lineage covers the groups that no longer exist.
- Kiroween 2026 judges (Resurrection category): they open the live app without logging in
  and use the terminal in the browser at https://al.sedaily.ai. No client, account or
  password is needed. Whether a public SSH or telnet port is opened for them is agenda
  issue #1 and is still undecided; until it is decided the BBS binds 127.0.0.1 only.

## Scope of version 1 (decided by the product owner on 2026-11-20)
- One group only: **Daewoo Group**. The schema stays group-agnostic so more groups can be
  added later, but no other group's data, screens or tests are built now.
- Depth over breadth: pre-1999 core affiliates, turning points from 1998 to today, and the
  current successor of each affiliate, each claim backed by a verified source.
- Languages: English (default on first visit) and Korean first; Japanese and Chinese after
  the core features are complete.

## What "resurrection" means here
The 1998 terminal is not a CSS costume. One command engine produces a real ANSI/VT100
byte stream that is rendered by a terminal emulator in the browser and by any SSH or
telnet client, the way PC-communication BBSes (Hitel, Chollian) were used in the 1990s.
The browser is the surface a judge sees; `npm run bbs` runs the same session on loopback
for SSH and telnet, which is how the byte stream is shown to be real.

## Non-negotiables
- No fabricated facts, dates, URLs or excerpts. Anything not verified is a recorded gap
  ("TODO"), never shown as fact. See `journalism-grounding.md`.
- Core features (terminal, lineage graph, microfilm viewer) must work with the AI
  endpoint switched off.
- Nothing in this repository touches production systems (en.sedaily.com is read-only).
