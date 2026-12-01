# Demo video script v2 — one company, one proof chain

Target: 2:50, public YouTube, under the three-minute Kiroween limit. This version replaces the
feature tour with one task: trace Hanwha Ocean back to 1998 and open the evidence. The working app
appears in the first frame. Every claim below comes from `data/groups/daewoo.json` or a repository
artifact shown on screen.

Recording rules (`docs/DEMO.md`, README "Usage by channel"):
- Record the production build or the live site after the next deploy, never a development server
  connected to private research.
- Browser at 1440 × 900, English UI. Phone shots at 390 × 844 (a real phone or device mode).
- Narration says nothing the screen or archive does not show. Numbers are read off the screen.
- Keep loading, cursor travel and repeated navigation out of the edit. Use clean cuts, not speeded audio.

## Storyboard

| # | Time | Screen and action | Narration (English) | Criterion proved |
|---|---|---|---|---|
| 1 | 0:00–0:08 | Live 2026 screen, Hanwha Ocean selected. On-screen question: `What was Hanwha Ocean in 1998?` | "Hanwha Ocean is a company people know today. What was it in 1998?" | Potential Impact, Presentation |
| 2 | 0:08–0:20 | Fast cuts: `18 paths` → `87 events` → `83 sources` → `21 gaps`, all read from the live archive | "Daewoo disappeared as a group. Its corporate record did not: eighteen paths now run through eighty-seven events, eighty-three sources, and twenty-one gaps we refuse to guess." | Potential Impact, Innovation |
| 3 | 0:20–0:38 | Black connect screen for no more than four seconds, then PC-tongsin blue. Type `WHOIS Hanwha Ocean` | "We brought back the interaction grammar of 1990s Korean PC communication to search that record: dial in, type a name, follow the numbered evidence." | Resurrection, Design |
| 4 | 0:38–1:03 | WHOIS result: show `1998 entity: sold`, then the year-by-year chain. Pause on 1999, 2000, 2001, 2015 and 2023. Use the pager without waiting between pages | "The answer is not one arrow. The archive follows Daewoo Shipbuilding through creditor support, a split, workout exit, renewed KDB support, and Hanwha's 2023 acquisition. The terminal gives the answer and the steps." | Potential Impact, Presentation |
| 5 | 1:03–1:22 | On the WHOIS evidence line, type `SOURCE <id>` for the 2023 event. Open the Seoul Economic Daily article; cut to Explorer with the same event selected | "Each step names its evidence. Open one source in the terminal, or inspect the same event in the modern explorer." | Potential Impact, Design |
| 6 | 1:22–1:38 | Explorer: event sources first, verification state, the gap note; then `Read the original` in the microfilm reader | "A source that opened is not called reviewed. A missing contemporary record stays a gap. The original remains one click away." | Potential Impact, Technological Implementation |
| 7 | 1:38–1:55 | `STORY 1999`: `NO CARRIER`; cut the redial to its final `CONNECT 2400`; Watch rises from the 1998 chamber to Hanwha Ocean in 2026 | "The 1999 line drops. We redial 2026 and watch the same record rise into the companies that remain." | Design, Innovation |
| 8 | 1:55–2:20 | Kiro evidence in four fast panels: `journalism-grounding.md`; one spec requirement; `npx tsx scripts/demo-blocked.ts` refusing an unsourced event; a focused citation/property test passing | "Kiro did not just generate the interface. Steering made the editorial rule persistent. Specs made it testable. The validator rejects an event without an accepted source, and property tests attack the citation guard with generated drafts." | Technological Implementation |
| 9 | 2:20–2:34 | MCP tool result for the same company, then split screen: browser terminal and real SSH at 80 × 25 | "The archive is also a read-only MCP tool. The browser, MCP, SSH and telnet all read the same public record; the two terminals render the same cells." | Technological Implementation, Innovation |
| 10 | 2:34–2:43 | Phone: tap a numbered menu line and one key on the touch bar; do not type a second query | "On a phone, taps send the same keystrokes instead of replacing the terminal grammar." | Design |
| 11 | 2:43–2:50 | Hanwha Ocean path on screen, then title card: `ATLAS Lineage · al.sedaily.ai · Seoul Economic Daily` | "We did not resurrect Daewoo. We resurrected a way to dial into a lost record, follow every step, and check the source." | Presentation, Resurrection |

## Why this sequence scores all five criteria

- **Potential Impact:** a concrete task begins the film and ends with an answer plus evidence. No
  unmeasured claim about what analysts usually do.
- **Technological Implementation:** one causal chain, not a feature count: steering → spec → rejected
  bad record → property test → MCP and product reading the accepted record.
- **Design:** the terminal finds, Watch carries time, Explorer verifies and microfilm shows the
  original. Each screen has one job.
- **Innovation / Idea:** the resurrected object is a working interaction grammar and terminal byte
  stream, applied to corporate lineage rather than nostalgia alone.
- **Presentation:** the app is visible at 0:00, the user question is clear by 0:08, and the entire
  demo follows one company.

## Shots that need a person

- #9: real SSH capture. Run `npm run bbs`, then `ssh -p 1998 guest@127.0.0.1` in an 80 × 25 terminal.
- #10: a real phone if available. Device mode is the fallback.
- #8: if Kiro IDE visibly fires the save hook, capture it. If not, show the committed hook config
  beside the validator run and do not claim that the IDE hook fired.

## Do not put these in the film

- A tour of every menu or all ten U.S. comparisons.
- The unpublished 12-successor/12-group calculation until its conflict with the eight-name summary
  is resolved.
- The en.sedaily.com sitemap mention count; it is a search clue, not an accepted article source.
- A statement that Kiro alone built the project.
- Long modem audio, 3D loading, setup commands or a scrolling test log.

## Check before upload

- Total under 3:00 (target 2:50); the app appears in the first frame.
- Public production data only; no private research path or row ID on screen.
- English narration and captions match the final recording, not this draft's planned action.
- Every link plays while logged out. The YouTube video is public or unlisted.
- Repository visibility and submission eligibility are checked separately in
  `docs/submission/judging-scorecard.md`.
