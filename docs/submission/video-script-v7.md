# Demo video script v7 — one direction in time, spoken naturally

First draft: `video-script.md` (kept unchanged). Target 2:50, under the 3:00 limit.

## What changed from the first draft

- **One company, and time runs one way.** The first draft toured the features. This version follows
  Hanwha Ocean only: 1998 peak → 1999 fall → 2026 scattered → follow one piece back. It is the flow
  agreed in `docs/design/narrative/worldview.md` (STORY 1999 → NO CARRIER → ATDT 2026 → explorer →
  original).
- **The search starts from today.** In 2026 the viewer types today's name, `Hanwha Ocean`, into the
  search box, then opens the same company in the 1998 terminal. Checked on the live site
  (2026-12-01): the search finds `Daewoo Shipbuilding & Marine Engineering → Hanwha Ocean`, and
  `Read it in the 1998 terminal` runs `ARTICLES` for that company (an article board with
  then/later labels).
- **The starting point is stated correctly.** In 1998 the shipyard was the shipbuilding arm of
  Daewoo Heavy Industries; it became Daewoo Shipbuilding when the parent split in 2000
  (`evt-2000-06-27-heavy-split`). The narration does not start the path at "Daewoo Shipbuilding &
  Marine Engineering", a later name.
- **The Seoul Economic Daily line moves to the evidence scene**, where the articles are on screen.
- **Spoken tone, with room to breathe.** Korean uses polite spoken endings with an occasional 요/죠;
  English uses contractions and short sentences. About 310 English words: roughly 2:15 of speech,
  leaving about 35 seconds for the connect sound, typing, the `NO CARRIER` silence and pauses.

Notation: `(화면)` screen, `(SFX)` sound, `(사이)` a one-second beat, `NA` narrator. English is the
recorded track; Korean is the team's reading text and the Korean subtitle base.

Facts used, all in `data/groups/daewoo.json` or `docs/kiro/README.md`:
1998 peak, 41 affiliates, second-largest business group (`evt-1998-peak`); 1999-08-26, 12
affiliates under workout (`evt-1999-08-26-workout`); 2000-04 dissolution
(`evt-2000-04-group-dissolved`); Hanwha Ocean path: 1999 KDB becomes a shareholder, 2000 parent
split, 2001 workout exit, 2015 accounting scandal and deeper KDB support, 2023-05-23 Hanwha
acquisition and new name; 83 sources published in Seoul Economic Daily, 1999–2026; 18 paths,
87 events, 21 gaps; 500 random drafts in the citation-guard property test.

Glossed on first use (spoken and as a caption): PC communication, workout, the state bank,
business group.

---

## S#1. 이름은 바뀐다 (0:00–0:25)

(화면) 2026년 3D 세계. 탑 위로 Hanwha Group, POSCO Group, Mirae Asset Group 이름표가 떠 있다.

NA: 회사는 이름을 바꿉니다. 주인도 바뀌죠.
(사이)
NA: 그래도 기록은 남습니다.

(화면) 카메라가 아래로 내려가 1998년 대우그룹 한 점. 자막: DAEWOO GROUP · 1998 · 41 affiliates

NA: 대우. 1998년, 계열사 41개. 한국 2위의 기업집단이었습니다.
NA: 그리고 2000년 4월, 그룹은 해체됩니다.
(사이)
NA: 대우는, 그렇게 사라졌을까요?

(화면) 한화오션, 포스코인터내셔널, 미래에셋증권. 이름이 하나씩 켜진다.

NA: 아니요. 조각들은 아직 여기 있습니다. 한화오션, 포스코인터내셔널, 미래에셋증권. 이름도, 주인도 바뀐 채로요.
NA: 어떻게 여기까지 왔을까요?

> EN
> "Companies change names. And owners."
> (beat)
> "But the record stays."
> "Daewoo. In 1998, Korea's number-two business group. Forty-one affiliates."
> "In April 2000, the group was dissolved."
> (beat)
> "Did Daewoo just disappear?"
> "No. Its pieces are still here. Hanwha Ocean, POSCO International, Mirae Asset Securities. New names, new owners."
> "How did they get here?"

## S#2. 1998년, 가장 컸던 해 (0:25–0:40)

(화면) 검은 화면에 커서 하나.

NA: 따라가려면, 1998년으로 돌아가야죠.
NA: PC통신으로 엽니다. 1990년대 한국에서, 전화선으로 접속하던 온라인 서비스예요.
NA: 전화를 겁니다.

(화면) `ATDT 1998` · (SFX) 모뎀 접속음, 3초 이내 · `CONNECT 2400` · 파란 PC통신 화면
(화면) 주메뉴에서 3번, 대우그룹 1998.

NA: 가장 컸던 때의 대우입니다.

> EN
> "To follow them, we go back to 1998."
> "Through PC communication: Korea's dial-up online services of the 1990s."
> "We dial in."
> "Daewoo, at its peak."

## S#3. 1999년, 회선이 끊긴다 (0:40–0:55)

(화면) `STORY 1999`. 줄이 하나씩 내려온다.

NA: 1년 뒤, 1999년 8월.
NA: 주력 계열사 12곳이 워크아웃에 들어갑니다. 채권단이 주도하는 구조조정이에요.

(화면) `NO CARRIER`. 소리 없이 1초.

NA: 그리고, 회선이 끊깁니다.

> EN
> "A year later. August 1999."
> "Twelve affiliates go into workout: a restructuring run by their creditors."
> (silence, one second)
> "And the line drops."

## S#4. 2026년, 흩어진 조각 (0:55–1:10)

(화면) `F5` · `ATDT 2026` · `CONNECT 2400` · 3D 세계가 1998년 아래에서 2026년 위로 올라온다.

NA: 다시 겁니다. 2026년.
NA: 하나였던 대우가, 여러 그룹에 흩어져 있습니다.

(화면) 검색창에 `Hanwha Ocean`을 친다. 결과: Daewoo Shipbuilding & Marine Engineering → Hanwha Ocean

NA: 하나만 따라가 볼까요. 오늘의 이름으로요. 한화오션.

> EN
> "We dial again. 2026."
> "One Daewoo, now spread across many groups."
> "Let's follow just one, by the name it has today. Hanwha Ocean."

## S#5. 한 조각을 따라간다 (1:10–1:40)

(화면) 오른쪽 패널: Still here. `Read it in the 1998 terminal`을 누른다. 이 회사의 기사 게시판이 뜬다.

NA: 1998년 화면으로 넘기면, 이 회사의 기사가 게시판처럼 줄지어 나옵니다.

(화면) `WHOIS 한화오션`을 친다. 연도 줄을 하나씩 짚는다.

NA: 출발점은 대우중공업의 조선소.
NA: 1999년, 국책은행인 산업은행이 주주가 됩니다. 2000년, 모회사가 쪼개지고 조선소가 따로 섭니다. 2001년, 워크아웃 졸업. 2015년, 회계 부정, 그리고 다시 산업은행.
(사이)
NA: 2023년. 한화가 인수하고, 이름이 한화오션이 되죠.

> EN
> "In the 1998 terminal, its articles line up like posts on a board."
> "It starts as the shipyard of Daewoo Heavy Industries."
> "1999: the state bank becomes a shareholder. 2000: the parent splits, and the shipyard stands alone. 2001: out of the workout. 2015: an accounting scandal, and the state bank again."
> (beat)
> "2023: Hanwha buys it. The name becomes Hanwha Ocean."

## S#6. 근거를 연다 (1:40–2:00)

(화면) 근거 줄에서 `SOURCE`를 쳐 2023년 기사를 연다. 이어서 같은 기사를 마이크로필름으로.

NA: 단계마다 근거 기사가 붙어 있습니다. 열면, 바로 읽을 수 있어요.
NA: 모두 1999년부터 2026년 사이, 서울경제 지면에 실린 기사들입니다.

(화면) 2001년 공백 표시.

NA: 그때의 기사를 아직 못 찾은 곳은, 비워 둡니다. 짐작으로 채우지 않아요.

> EN
> "Every step comes with its article. Open it, and read it right there."
> "All of them ran in Seoul Economic Daily, 1999 to 2026."
> "Where we haven't found one from the time, we leave a gap. We don't guess."

## S#7. 규칙 하나 (2:00–2:30)

(화면) `.kiro/steering/journalism-grounding.md`의 한 줄 → spec 요구사항.

NA: 이 아카이브를 관통하는 규칙이 하나 있습니다. 출처 없는 주장은 쓰지 않는다.
NA: Kiro steering에 한 번 적어 두었고, spec이 이걸 요구사항으로 만들었습니다.

(화면) `npx tsx scripts/demo-blocked.ts` 실행. 두 줄이 BLOCKED.

NA: 출처 없는 사건을 넣으면, 이렇게 막힙니다.

(화면) 속성 기반 테스트 통과 → Kiro에서 MCP로 한화오션 계보 조회.

NA: 무작위 답안 500개로 검사기를 시험했고요. Kiro는 MCP로 이 기록을 직접 찾아봅니다.

(화면) 왼쪽 브라우저 터미널, 오른쪽 실제 SSH 접속.

NA: 그리고 이 터미널, 진짜예요. SSH로 접속해도 같은 화면입니다.

> EN
> "One rule runs through this archive: no claim without a source."
> "We wrote it once in Kiro steering. The spec made it a requirement."
> "Add an event with no source, and it's blocked."
> "Five hundred random drafts test the answer checker. And through MCP, Kiro looks up the record itself."
> "And the terminal is real: over SSH, it's the same screen."

## S#8. 기록은 남는다 (2:30–2:50)

(화면) 숫자가 하나씩 켜진다. 이어서 한화오션의 경로 전체.

NA: 경로 18개, 사건 87개, 사료 83건.
(사이)
NA: 그리고 채우지 않은 빈칸 21곳.
NA: 우리가 되살린 건 대우가 아닙니다. 그 기록을, 끝까지 따라가는 길이죠.
(사이)
NA: 이름도, 주인도 바뀝니다. 그래도 기록은 남습니다.

(화면) 마지막 3초. ATLAS Lineage · al.sedaily.ai · Seoul Economic Daily

> EN
> "Eighteen paths. Eighty-seven events. Eighty-three sources."
> (beat)
> "And twenty-one gaps we chose not to fill."
> "What we brought back isn't Daewoo. It's a way to follow its record, all the way through."
> (beat)
> "Names change. Owners change. The record stays."

---

## Reading the lines aloud

- Calm, conversational pace, about 140 words a minute. Pause on every `(사이)`.
- Questions rise at the end and are followed by a short silence; the answer starts on the next cut.
- Numbers are read slowly, one breath each.
- Record the voice first, then cut footage to it. Do not speed the audio up to fit.

## Lines deliberately left out

- "The Daewoo Group is alive." The group was dissolved; its pieces continue.
- "In 1998 the path started at Daewoo Shipbuilding & Marine Engineering." That name came later.
- "PC communication was disappearing in the office." No accepted source in the archive supports it.
- A count of current groups. The archive summary names none since 2026-12-02; S#4 says "many groups".
- A claim that Kiro alone built the project, or that an IDE hook fired unless the capture shows it.

## Still needed

- Real SSH capture (a person; the agent cannot connect to localhost).
- The Hanwha Ocean MCP result captured from Kiro.
- A read-aloud timing pass against the footage.
