# Demo video script (draft, 2026-12-01)

Target: 2:50, public YouTube, under 3 minutes (Kiroween rule). Wording comes from
`docs/design/narrative/worldview.md` and `docs/submission/devpost.md`.

Recording rules (`docs/DEMO.md`, README "Usage by channel"):
- Record the production build or the live site after the next deploy, never a development server
  connected to private research.
- Browser at 1440 × 900, English UI. Phone shots at 390 × 844 (a real phone or the device mode).
- Narration says nothing the screen or the archive does not show. Numbers are read off the screen.

| # | Time | Screen and action | Narration (English) | Criterion |
|---|---|---|---|---|
| 1 | 0:00–0:12 | Black modem screen: `ATZ`, `OK`, `ATDT 1998`. Press a key: connect sound, `CONNECT 2400`, the blue screen | "In 1999 it was said to be over. Where did its pieces go?" | Presentation |
| 2 | 0:12–0:30 | The 1998 terminal object. Main menu in boxes, status line, F-key row. Press `F4` (Trace) | "This is a working 1990s Korean dial-up BBS. Numbered menus, typed commands, function keys. Not a costume: one engine draws every character." | Innovation, Design |
| 3 | 0:30–0:45 | Type a number: the Seoul Economic Daily article prints in full inside the 80×25 screen | "Every step of a company's path is a recorded event, and every event opens its source." | Potential Impact |
| 4 | 0:45–1:15 | Kiro: `.kiro/steering/journalism-grounding.md`, a spec `requirements.md`, then `npx tsx scripts/demo-blocked.ts` refusing a pasted wire excerpt and an unsourced event, then `READ 6` showing our own summary for a Yonhap story (as in `docs/DEMO.md`, Video 0:45–1:15) | "We wrote the journalism rules once, as Kiro steering, and made them fail as code. A pasted wire excerpt or an event without a source is refused before it reaches the archive." | Technological Implementation |
| 5 | 1:15–1:30 | `STORY 1999`: the workout line, then `NO CARRIER`. Press `F5`: `ATH0`, `ATDT 2026` | "August 1999. The line drops. Then we dial 2026." | Design, Presentation |
| 6 | 1:30–1:55 | 3D world, Watch plays: the camera moves from the 1998 chamber up to today's towers; two or three chapter cards; let the answer card show | "Eleven recorded events, from 1998 to today. Some pieces are still here, often under other names. Some ended. For some, the record stops." | Design, Potential Impact |
| 7 | 1:55–2:15 | Pick a company → `Graph and all sources` → pick an event: its sources first, the gap note, `Read the original in the microfilm reader` | "Every answer can be checked: the lineage, each event's sources, and the gaps we left blank instead of guessing." | Potential Impact, Technological Implementation |
| 8 | 2:15–2:30 | Split screen: the same menu over SSH (`ssh -p 1998 guest@127.0.0.1`) and in the browser | "The same session over SSH and telnet, cell for cell." | Technological Implementation |
| 9 | 2:30–2:40 | Phone: tap `2` on the key bar, tap a menu line | "On a phone, the keys send the same keystrokes a typist would." | Design |
| 10 | 2:40–2:50 | Title card: ATLAS Lineage · al.sedaily.ai · Seoul Economic Daily · MIT | "ATLAS Lineage. Dial 1998, and find where today's companies came from." | Presentation |

## Shots that need a person

- #8: the SSH capture. The agent cannot open an SSH session to localhost; record it with
  `npm run bbs` and a terminal at 80 × 25.
- #9: a real phone, if possible, after the deploy.

## Check before upload

- Total under 3:00 (target 2:50).
- No private research IDs on screen (production build only).
- Captions in English; the narration above can be used as the caption text.
