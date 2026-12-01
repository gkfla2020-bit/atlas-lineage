# Demo video script v3 — reviewed candidate

Previous version: `video-script-v2.md`. Review: `submission-review-v1.md`. Target: 2:50, public
YouTube, under the three-minute limit. The product appears in the first frame. The core story uses
three surfaces: Terminal finds, Explorer verifies, microfilm shows the original.

Recording rules:
- Production build or live site only; no private research connection.
- English UI at 1440 × 900. Phone at 390 × 844.
- Use clean cuts around loading, pointer travel and repeated connection waits.
- Narration states only what the screen, archive or committed artifact proves.

## Storyboard

| # | Time | Screen and action | Narration | Proof |
|---|---|---|---|---|
| 1 | 0:00–0:08 | Live 2026 screen with Hanwha Ocean selected. On-screen line: `This name began in 2023.` | "Hanwha Ocean took this name in 2023. Which Daewoo lineage led here?" | User question, first-frame product |
| 2 | 0:08–0:18 | The current company and the 1998 chamber share the frame; draw one visual line between them | "The answer is a path across separately reported names, owners and events." | Problem mechanism |
| 3 | 0:18–0:35 | Cut to the connect screen for at most three seconds, then type `WHOIS Hanwha Ocean` on PC-tongsin blue | "We brought back the interaction grammar of Korean PC communication to enter that record: dial in, type a name and follow the numbered evidence." | Resurrection, Design |
| 4 | 0:35–0:58 | WHOIS output. Hold on the year-by-year lines for 1999, 2000, 2001, 2015 and 2023 | "The archive records KDB support, a split that formed Daewoo Shipbuilding, workout exit, renewed support and Hanwha's acquisition. The terminal gives both the answer and its steps." | Potential Impact |
| 5 | 0:58–1:14 | Show the evidence count and type `SOURCE <id>` for the 2023 event. Open the source record | "A relation counts only when its evidence is recorded. Open any counted source from the same screen." | Evidence path |
| 6 | 1:14–1:32 | Explorer opens with the same company and event. Show source state and the 2001 contemporary-source gap; open microfilm | "Explorer verifies the event; microfilm shows the original. An opened page is not called reviewed, and a missing contemporary record stays a gap." | Design, trust |
| 7 | 1:32–1:44 | `STORY 1999`: `NO CARRIER`; cut directly to `CONNECT 2400` and a short Watch rise to 2026 | "The line drops in 1999. Redial 2026, and the same record rises into today's companies." | Narrative, Innovation |
| 8 | 1:44–2:13 | One Kiro rule moves through four matched shots: journalism steering line → corresponding spec requirement → `demo-blocked.ts` output → focused property test result | "Kiro changed what could enter the product. Steering made the editorial rule persistent; the spec made it testable; the validator blocks an unsourced event; generated tests attack the citation guard." | Technological Implementation |
| 9 | 2:13–2:31 | Read-only lineage MCP returns the Hanwha path; then split browser terminal and real SSH at 80 × 25 | "Kiro can trace the accepted public archive through MCP. The browser, SSH and telnet read the same terminal state, not a picture of one." | Kiro consequence, authentic terminal |
| 10 | 2:31–2:40 | Phone: tap one numbered menu line and one key on the touch bar | "On a phone, taps send the same keystrokes instead of replacing the grammar." | Accessibility, Design |
| 11 | 2:40–2:50 | Return to the sourced Hanwha path; title card only for the final three seconds | "We did not resurrect Daewoo. We resurrected a way to enter a lost record, follow the path and check the source." | Memorable close |

## Narration logic

The film answers five questions in order:

1. What is the task? — trace the Daewoo lineage behind Hanwha Ocean.
2. Why is it hard? — the evidence is event-shaped while the question is path-shaped.
3. What does the product do? — find, verify and open the original.
4. Why is this Resurrection? — a real PC-communication grammar and terminal state navigates it.
5. What did Kiro change? — the source rule becomes a requirement, rejection, test and public tool.

## Claims deliberately excluded

- Measured user demand, adoption or time saved.
- “Analysts usually cannot find this.”
- “Hanwha Ocean existed in 1998.” The film asks which lineage led to the 2023 name.
- The unresolved 12-successor/12-group calculation.
- The en.sedaily.com sitemap mention count.
- Observed Kiro hook execution unless the final capture actually shows it.
- A claim that the terminal is the only or fastest lineage interface.

## Shots requiring a person

- Real SSH: run `npm run bbs`, then `ssh -p 1998 guest@127.0.0.1` in an 80 × 25 terminal.
- Real phone if available; device mode is the fallback.
- Kiro IDE hook only if a visible real event occurs. The validator run is sufficient for the planned
  Kiro chain and must not be relabelled as a hook execution.

## Edit acceptance

- App visible at 0:00; question complete by 0:08.
- Hanwha answer and one source open by 1:14.
- At least 120 seconds show the product or Kiro evidence, not title cards.
- Total below 3:00; target 2:50.
- Captions match the recorded narration word for word.
- No private path, row ID or research excerpt on screen.
- Video, live app and repository open while logged out.
