# Kiroween 2026 judging scorecard v1

Internal submission control, 2026-12-01. This is not a prediction of the judges' score. It prevents
one strong dimension from hiding a weak one. Kiroween scores five criteria from 0 to 10, weighted
equally. Internal ready-to-submit target: at least 8 in every criterion.

Official criteria summary: [AWS's 2026 Kiroween guide](https://aws.amazon.com/jp/blogs/news/kiroween-2026/).
General judging behavior: [Devpost interviews with five judges](https://info.devpost.com/blog/hackathon-judging-tips).
Video guidance: [Devpost demo guide](https://info.devpost.com/blog/6-tips-for-making-a-hackathon-demo-video).

## Gate 0 — eligibility before points

A failure here can stop the project before the scored round.

| Requirement | Evidence | Current state | Exit condition |
|---|---|---|---|
| Public GitHub repository | `https://github.com/gkfla2020-bit/atlas-lineage` | **BLOCKED: private when checked 2026-12-01** | Team approves public visibility; open the URL logged out |
| Open-source license | root `LICENSE` | PASS: MIT, recognized by GitHub's license API | Recheck after repository becomes public |
| Root `.kiro/` committed and not ignored | `.kiro/specs`, `.kiro/steering`, `.kiro/hooks`, `.kiro/settings/mcp.json` | PASS in repository | Open the tree logged out |
| Working app URL | `https://al.sedaily.ai/` | PASS on last live check; recheck at submission | Run the judge path logged out |
| Public YouTube demo under 3:00 | `docs/submission/video-script-v2.md` | BLOCKED: final video not uploaded | Play logged out; duration < 3:00 |
| English submission and test instructions | Devpost, README, captions | PARTIAL | One final language pass |
| Declared prior code or assets, if any | Devpost disclosure | REVIEW REQUIRED | Team confirms the disclosure |

## The one judge path

A judge should be able to answer this without learning the product first:

> What was Hanwha Ocean in 1998, which recorded events connect it to 2023, and where is the original
> evidence?

Success path:

1. See Hanwha Ocean in 2026.
2. Dial 1998 and run `WHOIS Hanwha Ocean`.
3. Read the year-by-year chain and open one `SOURCE`.
4. Inspect the same event in Explorer and open the original.
5. See how Kiro's rules reject an unsupported event.

All submission text, the video and README should use this path before mentioning secondary features.

## Scorecard

### Potential Impact — internal status: 6/10

What the criterion asks: a real user, a real problem, a demo that answers it, usefulness and
accessibility.

Strong evidence already present:
- Daewoo's archive is a bounded, real corpus: 18 traced companies, 87 events, 83 sources and 21
  explicit gaps.
- Search starts from a current name, not from prior knowledge of Daewoo.
- The answer includes the route and evidence, not only a generated sentence.
- Unknown relations remain gaps instead of inferred edges.

Gap that matters:
- There is no completed observation of an outside person doing the task. Do not invent user demand
  or claim that foreign analysts usually fail.

Controllable proof now:
- Make the video perform the complete Hanwha Ocean task in under 75 seconds.
- Put the exact problem sentence and archive counts in Devpost.
- If lightweight user-task observations become available before submission, add the measured result;
  otherwise state no result.

Ready when:
- A judge knows the user, question and answer by 1:22 of the video.
- Every public number resolves to archive data or an accepted source.

### Technological Implementation — internal status: 8/10

What the criterion asks: deep and deliberate Kiro use, multiple Kiro features used effectively,
iteration and engineering judgment.

Strong evidence already present:
- Eight specs connect requirements, design and tasks to the terminal, graph, archivist and continuity.
- Journalism steering changes what data may enter the product.
- `scripts/demo-blocked.ts` proves an unsourced event and forbidden excerpt are rejected.
- Property tests attack parser, transport parity and citation-guard invariants.
- The read-only lineage MCP server exposes the same public archive to Kiro.
- One terminal engine serves browser, SSH and telnet.

Gap that matters:
- The Kiro IDE firing the configured hooks was not observed in the recorded probes. Do not present a
  configured hook as a captured execution event.

Highest-impact proof:
- Video one causal chain: steering rule → spec requirement → validator refusal → property test → MCP
  result → working product.
- Keep counts in the written submission; show behavior in the film.

Ready when:
- Every Kiro claim points to a committed artifact and one visible consequence.
- The demo distinguishes what Kiro decided, what code enforces and what was manually reviewed.

### Design — internal status: 8/10

What the criterion asks: a cohesive product, intuitive use, polish and intentional design.

Strong evidence already present:
- The two eras have deliberately different visual languages.
- Terminal, Watch, Explorer and microfilm use one archive but answer different questions.
- The terminal is keyboard-first; phone controls send real keystrokes.
- Missing data and review state are visible in words, not color alone.

Gap that matters:
- A feature tour makes the screens look repetitive. Loading and long modem sequences weaken polish.

Highest-impact proof:
- One task crosses the screens. Cut loading and repeated navigation from the video.
- Use the screen roles in `docs/design/narrative/worldview-v2.md` as an editing rule.

Ready when:
- No screen appears only because it exists.
- The complete judge path works at desktop width; final phone check remains a pre-submit QA item.

### Innovation / Idea — internal status: 9/10

What the criterion asks: originality and an unusual combination of technology or public data.

Strong evidence already present:
- The resurrected object is the interaction grammar of Korean PC communication, not a CRT skin.
- The web and real terminal transports share the same 80 × 25 state and CP949-width rules.
- That grammar is applied to a current corporate-lineage question with evidence and explicit gaps.
- SEC records provide a comparison corpus without flattening outcomes into alive/dead.

Risk:
- If the film begins with a long retro intro, judges may classify it as nostalgia before seeing the
  lineage problem.

Highest-impact proof:
- Start in 2026 with Hanwha Ocean, then dial backward.
- End with the same browser/SSH cells and the line: we resurrected a way to enter a lost record, not
  the vanished group.

Ready when:
- The current problem is visible before the retro device becomes the focus.

### Presentation — internal status: 5/10 until the video exists

What the criterion asks: the product working from start to finish, who and what it is for, clarity and
memorability.

Strong foundation:
- `docs/submission/video-script-v2.md` is timed at 2:50 and maps every scene to a criterion.
- Hanwha Ocean provides one memorable thread.

Blockers:
- No final public video.
- Real SSH shot not captured.
- Final narration and captions not timed against footage.

Highest-impact proof:
- App on screen at 0:00; user question by 0:08.
- At least 120 seconds of the 170-second target shows the working product or Kiro evidence, not title
  cards.
- Record a one-take fallback before polishing.

Ready when:
- Video plays logged out, remains under 3:00 and shows the complete path without explanation from the
  submission text.

## Work order by score impact

1. Resolve repository visibility. This protects eligibility, not one score.
2. Record a rough end-to-end Hanwha Ocean cut. This exposes missing actions before editing.
3. Capture Kiro's causal proof and SSH parity. This improves implementation and innovation together.
4. Cut the final film and align `docs/submission/devpost-v2.md` to it. This improves all five criteria.
5. Run the short pre-submit QA: phone, logged-out links, license, captions and live sources.

Do not add another product mode, comparison, visualization or backend before these five items are
complete unless the judge path is broken.
