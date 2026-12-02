# Demo video script v4 — narration skeleton

Previous version: `video-script-v3.md` (kept unchanged). This version builds the film on one message:

> Names and owners change. The record remains.

Length rule: the Kiroween demo must be under 3:00; judges need not watch past 3:00. Target 2:50,
about 290 English narration words, leaving silence for typing, the connect sound and screen reading.

Every narrated fact comes from `data/groups/daewoo.json`:
- 1998: 41 affiliates, 396 overseas subsidiaries, second-largest group (`evt-1998-peak`).
- 1999-08-26: creditors put 12 affiliates under workout (`evt-1999-08-26-workout`).
- 2000-04: the group was dissolved (`evt-2000-04-group-dissolved`).
- Hanwha Ocean path: 1999 KDB support, 2000 split, 2001 workout exit, 2015 KDB support,
  2023-05-23 Hanwha acquisition and new name.
- 83 source records, all published in Seoul Economic Daily (80 of its own articles and 3 Yonhap
  stories it carried), 1999–2026. 18 paths, 87 events, 21 gaps.

The live product is on screen from 0:00: narration plays over product footage, never over a blank card.

## Act 1 — The question (0:00–0:25)

Screen: the live 2026 view with Hanwha Ocean; a Seoul Economic Daily page in the microfilm reader;
the 2000 dissolution event; three current names.

- KO: 이름과 주인이 바뀌어도 기록은 남는다. 1999년부터 2026년까지, 사건은 출처와 함께 서울경제
  지면에 남았다. 대우는 죽은 것인가? 그룹은 2000년 4월 해체됐다. 그러나 조각은 살아 있다.
  한화오션, 포스코인터내셔널, 미래에셋증권. 이름을 바꾼 채. 남아 있는 흔적을 어떻게 찾아갈 것인가?
- EN: "Names change. Owners change. The record remains. From 1999 to 2026, every step was printed,
  with its source, in Seoul Economic Daily. So is Daewoo dead? The group was dissolved in April
  2000. Its pieces were not: Hanwha Ocean, POSCO International, Mirae Asset Securities, under new
  names. How do you follow what remains?"

## Act 2 — Dial in (0:25–0:40)

Screen: the 1998 peak line; `ATDT 1998`; at most three seconds of the connect sound; `CONNECT 2400`;
the blue PC-communication screen.

- KO: 1998년으로 돌아간다. 계열사 41개, 재계 2위. 대우가 가장 컸던 해. 그해의 기록을, PC통신의
  방식으로 연다.
- EN: "Go back to 1998, Daewoo's largest year: forty-one affiliates, second in Korea. Open that
  record the way Korean PC communication did. Dial in."

## Act 3 — Trace (0:40–1:10)

Screen: type `WHOIS Hanwha Ocean`; hold on the summary and the year lines 1999, 2000, 2001, 2015, 2023.

- KO: 오늘의 이름을 친다. 터미널은 그 뒤의 대우 조선소와 사이의 단계를 보여 준다. 1999년 산업은행
  지원, 2000년 분할, 2001년 워크아웃 졸업, 2015년 다시 지원, 2023년 한화 인수.
- EN: "Type today's name. The terminal names the Daewoo shipyard behind it, and every step in
  between: state-bank support in 1999, a split in 2000, out of workout in 2001, support again in
  2015, and Hanwha's takeover in 2023."

## Act 4 — Evidence (1:10–1:35)

Screen: `SOURCE <id>` for the 2023 step; Explorer with the same event; microfilm original; the 2001 gap.

- KO: 단계마다 출처가 있다. 하나를 열면 그 기사가 나온다. 탐색기는 같은 사건을, 마이크로필름은 원문을
  보여 준다. 그때의 기사를 찾지 못한 곳은 추측 대신 공백으로 남긴다.
- EN: "Every step names its source. Open one, and the article is right there. The explorer shows the
  same event; the microfilm shows the original. Where we have not found an article from the time,
  we leave a gap instead of a guess."

## Act 5 — The line drops (1:35–1:50)

Screen: `STORY 1999`; `NO CARRIER`; cut straight to `ATDT 2026` and `CONNECT 2400`; a short Watch rise.

- KO: 1999년 8월, 주력 계열사 12곳이 워크아웃에 들어간다. 회선이 끊긴다. 2026년으로 다시 건다.
  같은 기록이 오늘의 회사들로 이어진다.
- EN: "In August 1999, twelve affiliates go into workout. The line drops. Redial 2026, and the same
  record rises into today's companies."

## Act 6 — How Kiro kept the rule (1:50–2:25)

Screen, one rule through matched shots: the steering line → the spec requirement →
`npx tsx scripts/demo-blocked.ts` refusing an unsourced event → a focused property test → the lineage
MCP result → browser terminal beside a real SSH session.

- KO: 그 원칙을 Kiro가 만드는 내내 지켰다. 출처 없는 주장은 없다. 한 번 steering으로 썼고, spec이
  요구사항으로 바꿨다. 출처 없는 사건을 넣으면 검증기가 거절한다. 자동 생성 테스트가 답변 검사를
  공격한다. 같은 기록은 MCP로 Kiro가 직접 조회하는 도구다. 터미널도 진짜다. SSH에서 같은 화면이 뜬다.
- EN: "Kiro kept that rule through the whole build. We wrote it once, as steering: no claim without
  a source. Specs turned it into requirements. Paste in an unsourced event, and the validator
  refuses it. Generated tests attack the answer guard. The same archive is a tool Kiro can query,
  through MCP. And the terminal is real: the same screen, over SSH."

## Act 7 — Close (2:25–2:50)

Screen: the counts read off the live archive; the Hanwha path; title card only for the last three
seconds (ATLAS Lineage · al.sedaily.ai · Seoul Economic Daily).

- KO: 경로 18개, 사건 87개, 사료 83건, 채우지 않은 공백 21곳. 우리는 대우를 되살리지 않았다.
  그 기록을 끝까지 따라가는 길을 다시 열었다. 이름과 주인이 바뀌어도, 기록은 남는다.
- EN: "Eighteen paths. Eighty-seven events. Eighty-three sources. Twenty-one gaps we did not fill.
  We did not bring Daewoo back. We reopened the way to follow its record. Names and owners change.
  The record remains."

## Lines deliberately left out

- "The Daewoo Group is alive." The group was dissolved; its pieces continue.
- "1998, when Daewoo's traces were vanishing." 1998 is the archive's peak year.
- "PC communication was disappearing in the office." No accepted source in the archive supports it.
  Add only after a person finds an accepted article.
- A claim that Kiro alone built the project, or that an IDE hook fired unless the capture shows it.

## Still needed

- Real SSH capture (a person; the agent cannot connect to localhost).
- A Hanwha Ocean MCP result captured from Kiro.
- Timing pass: read the EN lines aloud against the footage; cut setup before demo.
