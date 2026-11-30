# Daewoo source ledger (handoff, 2026-11-20)

Read this first in a new session. It lists every article ID received or found in the first
session, the corrections that changed the data, and what is still open. The data itself is
`data/groups/daewoo.json` (at handoff: 56 sources, 18 affiliates, 62 events, 21 gaps, 146 citations, all
references resolve, no excerpt over 200 characters). Since the merge of 2026-11-27 (team review data of 2026-11-24):
83 sources, 18 affiliates, 87 events, 21 gaps. The 29 sources the team review added are in `daewoo.json`; they do
not have rows in the table below yet.

## Source rules in force (latest first)
1. **2026-11-23, user:** Accepted fact sources are Seoul Economic Daily articles, articles by
   news outlets listed in BigKinds, and official records of the KFTC, DART, the courts and the
   Official Gazette. Listing is decided by the outlet that wrote the story (Naver/Daum copies
   count as the original outlet, wire stories as the wire service) and confirmed by a person;
   until then the outlet is "확인 필요". Later the same day the official records were widened
   to disclosures, public notices, judgments and resolutions that the Korea Exchange
   (KRX KIND) or a government agency publishes as required by law; press releases and
   promotional material of companies and public institutions do not count. Everything else is for date cross-checks and search
   hints only. A source counts as verified only when its excerpt is found verbatim on the
   page; excerpts over 125 characters are re-opened by a person before demo use. Excerpts
   (amended by the 2026-11-23 08:55 decision, see the next entry): Seoul Economic Daily and
   official records, 200 characters in Korean or 30 words in English; other outlets, no
   excerpt. Full text: `.kiro/steering/journalism-grounding.md` rule 1.
1a. **2026-11-23 08:55, product owner:** an article by any outlet other than Seoul Economic
   Daily appears in the repository and on screens without an excerpt: publisher, date,
   title, link and our own sentence (`wireSummary`). A Yonhap story carried on sedaily.com
   is Yonhap's article. The verbatim excerpt used for the match check stays in the private
   research folder (title and excerpt within 200 characters), linked by record and source
   id (research source row id for deep-research rows). The BigKinds terms check is no longer
   a condition for writing. Old git history keeps the excerpts it already holds.
2. **2026-11-20 09:53, user (superseded 2026-11-23 08:55 for other outlets):** excerpts from
   other outlets' stories (Yonhap included) may be quoted. Always show publisher, reporter,
   input date and original link. Never invent anything not verified. (This replaced the 09:32
   rule that Yonhap stories carried no excerpt.)
3. Primary source per turning point: a Seoul Economic Daily staff article when one exists;
   Yonhap stories carried on sedaily.com (`wire: "yonhap"`) are secondary unless nothing else exists.
   Under rule 1 these are Yonhap articles: they count once a person confirms Yonhap's listing.
4. Publication date = the article page's input date (`article:published_time`, KST), not the
   date a search engine shows.
5. Non-SED records (FSS, Yonhap's own site) are used only as date cross-checks (`crossChecks`).
   Since rule 1, Yonhap's own site counts once Yonhap's listing is confirmed; the FSS is not
   one of the four official sources and stays a cross-check.
6. If no www.sedaily.com page exists, a Naver News copy of the same SED story (press code 011)
   may be cited and is labelled "Seoul Economic Daily via Naver News" (`via: "naver-news"`).
7. Do not bypass the www.sedaily.com search page's human check. Find IDs with
   Google `site:sedaily.com <keywords>` instead; `/NewsView/<code>` redirects to `/article/<id>`.
   BigKinds is searched by a person only, never scraped.

## Corrections that changed the data
| Time | From | Correction | Applied |
|---|---|---|---|
| 09:08 | Aside | Period articles are openable at `www.sedaily.com/article/<id>`; the "retrospective sources first" premise was wrong | Yes: contemporary staff articles are now primary; design.md decision rewritten |
| 09:17 | Aside | LICENSE holder = "Seoul Economic Daily" (user confirms before the public repo) | Yes |
| 09:24 | Aside | DSME left the workout on **2001-08-23**; 10444915's "2002년 8월" is wrong | Yes: event dated 2001-08-23, editor's note on the citation, FSS + Yonhap cross-checks; **2026-11-25: shown as the year 2001 only** (review item b of 2026-11-24: day precision needs a primary print source) |
| 09:24 | Aside | Doosan Infracore rename/closing = 10435004, **2005-04-29** | Yes |
| 09:32 | Aside | 10099961 is the primary source for the 1999-08-26 workout; 10444915 is a Yonhap story | Yes |
| 09:32 | Aside | ID list 1–18 (see table) | Yes, all fetched and checked |
| 09:59 | Aside | Hanwha Ocean launch 13680252; KG steps 13425247/13469849/13519714; Mirae closing 11366224; Daeyu 11808852; Dongbu via Naver | Yes |
| own | Kiro | en.sedaily.com URLs for GM Korea (2026-01-01) and Doosan/SK Siltron (2025-12-17) answer 404 | Not cited |
| own | Kiro | Two 2019 staff articles date the group's dissolution to April 2000; era.dissolved = 2000 | Yes |
| 2026-11-25 | User (team review of 2026-11-24) | Enter the turning points of `gap-event-not-entered` | 4 of 6 entered from 10444915 with our own sentence (1993-03-22, 1998-12-08, 1999-06, 1999-11); 1992-10 GM split and 2023 FTC approval stay in the gap |
| 2026-11-25 | User | The FSS cross-check note of the DSME exit quoted the release | Yes: replaced with our own sentence; `validate:data` fails on a quoted note (`crosscheck-quote`) |
| 2026-11-27 | User (merge of the teammates' branch `feat/1998-tui-visual-upgrade`) | Take the team review data (87 events, 83 sources) and apply our rules again | Yes: our four turning points of 2026-11-25 gave way to the team's six; 19 Yonhap excerpts and 4 quoted cross-check notes became our sentences (kept outside the repository); two of our sentences were corrected against the excerpts (1993 declaration, end of June 1999) |

## Article ledger
Status: **확인** = fetched and quoted as primary · **보조** = fetched, secondary or unused ·
**gap** = still missing (see `gaps` in daewoo.json). IDs are `www.sedaily.com/article/<id>`
unless marked en (en.sedaily.com) or Naver.

| Turning point | Date | Article ID | Outlet · reporter (input date) | Status |
|---|---|---|---|---|
| Daewoo Industrial founded | 1967-03-22 | 12500036 | SED 박시진 (2019-12-10) | 확인 (retrospective) |
| Saehan Motor stake bought | 1978-07 | 10097618 | SED 정승량 (1999-08-06) | 확인 |
| Okpo shipyard / Daewoo Shipbuilding | 1978 | 12500837 | SED 박한신 (2019-12-10) | 확인 |
| Renamed Daewoo Motor | 1983 | 10097618 | SED 정승량 | 확인 |
| Daewoo–GM split | 1992-10 | 10097618 | SED 정승량 | 확인 (entered by the team review, 2026-11-24) |
| "Global management" | 1993-03-22 | 10444915 | Yonhap via SED (2005-06-13) | 보조 only → gap (entered by the team review; our sentence only) |
| Daewoo–GM alliance MOU | 1998-02 | 10097618 | SED 정승량 | 확인 |
| Ssangyong Motor acquired | 1998 | 10444915 | Yonhap via SED | 보조 only → gap |
| No. 2 group, 41 affiliates | 1998 | 12499840 | SED 양철민 (2019-12-10) | 확인 |
| Plan 41 → 10 affiliates | 1998-12-08 | 10444915 | Yonhap via SED | 보조 only → gap (entered by the team review; our sentence only) |
| Daewoo Corp. self-rescue 263bn | 1999-05-03 | 10084258 | SED 김형기 (1999-05-03) | 확인 |
| Samsung Motors big deal fails | 1999-06 | 10444915 | Yonhap via SED | 보조 only → gap (entered by the team review; our sentence only, month only) |
| Creditors' 4tn new support, collateral | 1999-07-19 | 10095095 | SED 김영기 (1999-07-19) | 확인 |
| 12 affiliates into workout | 1999-08-26 | 10099961 | SED 김영기 (1999-08-27) | 확인; 10444915 보조 |
| 10 affiliates under bank management | 1999-09-06 | 10444915 | Yonhap via SED | 보조 only → gap |
| KAI launched | 1999-10-01 | 10104455 · 10097943 | SED 이훈 (1999-10-10) · 손동영 (1999-08-10) | 확인 · 보조 |
| Kim's resignation accepted | 1999-11 | 10444915 | Yonhap via SED | 보조 only → gap (entered by the team review; our sentence only, month only) |
| KDB stake in DSME | 1999 | en 2026-10-05 | SED English edition | 확인 (retrospective) |
| Group dissolved | 2000-04 | 12500036 · 12499840 | SED 박시진 · 양철민 (2019-12-10) | 확인 |
| Ssangyong Motor separated | 2000-04 | 10444915 | Yonhap via SED | 보조 only → gap |
| Daewoo Heavy split approved | 2000-06-27 | 10144107 · 10139653 | SED 임석훈 (2000-06-27 · 2000-05-16) | 확인 · 보조 |
| Construction arm → Daewoo E&C (plan) | 2000-08-11 | 10148886 | SED 권구찬 (2000-08-11) | 확인 |
| Daewoo Motor final default | 2000-11 | 10157013 · 10157061 | SED 이진우 · 김상연 (2000-11-08) | 확인 (10157084, 10157065 are Yonhap, unused) |
| Daewoo Corp. split into three | 2000-12-27 | 10162736 | Yonhap via SED (2000-12-26) | 보조 as primary → gap |
| DSME exits workout | 2001 | 13491045 ("2001년 워크아웃 졸업 이후 21년 만") + FSS 2001-09-05·Yonhap 2009-01-21 cross-checks | SED 유현욱 (2022-09-26) | 2026-11-24: 서울경제가 연 단위로만 적어 날짜를 2001로 낮추고 10444915의 "2002년 8월" 인용을 뺐다. 8월 23일은 cross-check로만 남는다. |
| Daewoo Comprehensive Machinery exits | 2001-11 | 10444915 | Yonhap via SED | 보조 only → gap |
| Daewoo Motor sold to GM ($1.2bn) | 2002-04-30 | 10256784 | SED, no byline (2002-12-26) | 확인 |
| GM Daewoo launched | 2002-10-17 | 10472690 | Yonhap via SED (2005-10-16), date derived | gap (launch-day article) |
| Daewoo Electronics good/bad split | 2002 | 10444915 | Yonhap via SED | 보조 only → gap |
| Daewoo Telecom divisions split/sold | 2002 | 10444915 | Yonhap via SED | 보조 only → gap |
| Daewoo Motor Sales exits | 2002-11 | 10444915 | Yonhap via SED | 보조 only → gap |
| Daewoo E&C, Daewoo Intl exit | 2003-12 | 10444915 | Yonhap via SED | 보조 only → gap |
| SAIC buys Ssangyong Motor | 2004-10 | 10444915 | Yonhap via SED | 보조 only → gap |
| Supreme Court 23.0358tn penalties | 2005-04 | en 2026-09-06 | SED English edition | 확인 (retrospective) |
| Matlin Patterson buys Orion Electric | 2005-04 | 10444915 | Yonhap via SED | 보조 only → gap |
| Doosan Infracore (rename + closing) | 2005-04-29 | 10435004 | SED 김홍길 (2005-04-29) | 확인 |
| June 2005 status (KDB/Daewoo Sec., Hyundai Card, liquidation, Daewoo Electronics) | 2005-06-13 | 10444915 | Yonhap via SED | 보조 only → gap |
| Kim returns, surrenders | 2005-06-14 | 10445219 · 10445212 | SED, no byline (2005-06-14) | 확인 · 보조 |
| High Court 17.9253tn penalties | 2006-11 | 12500623 · en 2026-09-06 | SED 윤경환 (2019-12-10) | 확인 (retrospective) |
| Kumho signs for 72.1% of Daewoo E&C | 2006-11-15 | 10561334 | SED, no byline (2006-11-15) | 확인; closing date gap |
| Dayyani deal for Daewoo Electronics fails | 2010 | en 2026-09-30 | SED English edition | 확인 (retrospective) |
| KDB to buy Daewoo E&C alone | 2010-08-04 | 10806440 | SED 서정명 (2010-08-04) | 확인 |
| POSCO to buy 68% of Daewoo Intl | 2010-08-26 | 10811876 | SED, no byline | 확인 (보조) |
| POSCO signs SPA | 2010-08-30 | 10812450 | SED, no byline | 확인 |
| POSCO adds Daewoo Intl as affiliate (67.96%) | 2010-11-01 | 10827577 | SED 이재유 (2010-11-01) | 확인 |
| KDB PEF pays 1tn into Daewoo E&C | 2010-12-29 | 10843236 | SED, no byline | 확인 |
| GM Daewoo → GM Korea announced | 2011-01-20 | 10854376 | SED, no byline | 확인; effective date gap |
| Dongbu takes over Daewoo Electronics | 2013 | 12500837 ("2013년 동부그룹에 인수되며 동부대우전자로 변경됐다") | SED 박한신 (2019-12-10) | 2026-11-24: 허용 도메인 밖 Naver 2건을 서울경제 원문으로 교체하며 날짜를 연 단위로 낮췄다. |
| Dongbu 138bn investment split | 2013-02-04 | Naver 011/0002301736 | SED 김종성 via Naver News | 보조 (unused) |
| KAMCO closes Daewoo Electronics sale | 2013-02-15 (not cited) | Naver 011/0002304834 | SED via Naver News (Aside: 서민우) | 삭제: 허용 도메인 위반. 일 단위는 서울경제로 확인되지 않아 사건 날짜에서 뺐다. |
| DSME accounting scandal, KDB support | 2015 | en 2026-10-05 | SED English edition | 확인 (retrospective) |
| Mirae preferred bidder | 2015-12 | — | — | gap |
| 'KDB' dropped from Daewoo Securities name | 2016-04-03 | 11364162 | SED 김민형 | 보조 (unused) |
| Mirae pays balance, closing agreement | 2016-04-07 | 11366224 | SED 유주희 (2016-04-07) | 확인 |
| Merged Mirae Asset Daewoo launched | 2016-12-29 | 11499665 | SED 김현상 (2016-12-29) | 확인 |
| Daeyu signs for Dongbu Daewoo Electronics | 2018-02-09 | 11808852 | SED 김경민 (2018-02-10) | 확인 |
| Plan to revive the name 대우전자 | 2018-02-20 | 11818091 | SED 한재영 | 보조 (unused); closing/rename gap |
| POSCO Daewoo → POSCO International | 2019-04 | 12499840 | SED 양철민 (2019-12-10) | 확인 |
| Kim Woo-choong dies | 2019-12-09 | 12500623 | SED 윤경환 (2019-12-10) | 확인 |
| Companies still named Daewoo | 2019-12-10 | 12500036 · 12500837 · 12499840 | SED 박시진 · 박한신 · 양철민 | 확인 |
| HHI–KDBI sign for Doosan Infracore | 2021-02-05 | 12976991 | SED 한동희 | 확인 |
| Mirae Asset Daewoo → Mirae Asset Securities | 2021-03 | 13005053 | SED 이혜진 (2021-03-09) | 확인; AGM approval gap |
| FTC approves Doosan Infracore deal | 2021-07-27 | 13139989 | SED 김우보 | 확인 |
| Renamed Hyundai Doosan Infracore | 2021 | 13224617 | SED 박효정 (2021-11-03) | 확인 |
| Jungheung acquires Daewoo E&C | 2021 | en 2026-08-06 | SED English edition | 확인; Korean article gap |
| KG to buy Ssangyong (scoop) | 2022-06-27 | 13424479 | SED 임세원·김선영 | 보조 (unused) |
| Court approves KG as final buyer | 2022-06-28 | 13425247 · 13425443 | SED 김창영 · 김선영·김창영 | 확인 · 보조 |
| Rehabilitation plan approved, KG owner | 2022-08-26 | 13469849 | SED 김창영 | 확인 |
| Rehabilitation ends | 2022-11-11 | 13519714 · 13520125 | SED 최성욱 · 김기혁 | 확인 · 보조 |
| Renamed KG Mobility | 2023-03-22 | 13624008 | SED 김기혁 | 확인 |
| FTC approves Hanwha–DSME deal | 2023-04-27 | 13657978 | SED, no byline (2023-04-27) | 확인 (entered by the team review, 2026-11-24) |
| DSME rename planned | 2023-05-14 | 13670716 | SED 유창욱 | 보조 (unused) |
| Hanwha completes takeover, Hanwha Ocean | 2023-05-23 | 13680252 | SED 박호현 (2023-05-24) | 확인 |
| Standalone forfeiture law | 2026-08-20 | en 2026-09-06 | SED English edition | 확인 |

Current successors (all en.sedaily.com, fetched 2026-11-20): Hanwha Ocean (2026-10-05,
2026-04-28) · POSCO International (2026-11-19, 2026-08-07) · Daewoo E&C/Jungheung (2026-08-06) ·
KAI (2026-08-20) · GM Korea (2026-04-10) · Mirae Asset Securities (2026-04-01) ·
KG Mobility (2026-08-03) · Hyundai Card/Hyundai Motor Group (2026-11-18).
Last verified only (not current): Doosan Infracore→Hyundai Doosan Infracore (2021) ·
Winia Daewoo (2019) · Orion Electric (2005).

## Open items for the next session
1. Hooks and steering were **not** seen to run in this Kiro Crew session: its workspace root is
   the parent folder of this repository, and saving `data/groups/daewoo.json` produced no hook
   output. Check them in a Kiro session opened at `atlas-lineage/`, and only then describe them
   in the Devpost text. The hook and MCP commands point to scripts that do not exist yet
   (`scripts/validate-data.ts`, `check-i18n.ts`, `check-gitignore.mjs`,
   `hooks/guard-gitignore.mjs`, `mcp/lineage-mcp.ts`).
2. `npm run verify:sources` (2026-11-25) works offline: it reads saved article copies and
   writes `data/verification/sources.json`; its first run waits for the copies. A team check
   of 2026-11-24 opened every cited URL once (83 Daewoo, 40 SEC, all passed); its record is
   `data/verification/team-check-2026-11-24.json`. The 2026-11-20 checks above were done by
   hand with `scripts/research/fetch-articles.ts`.
3. The three Yonhap stories in daewoo.json (`sed-10162736`, `sed-10444915`, `sed-10472690`)
   carry our own `wireSummary` sentence and no excerpt (decision of 2026-11-23 08:55); their
   verbatim excerpts are in the private research folder outside this repository. They still
   wait for a person to confirm Yonhap's BigKinds listing before they count as accepted
   sources under rule 1.
   Merge of 2026-11-27: the teammates' branch carried 19 Yonhap excerpts (and one on the
   source record); they were replaced by our sentences and kept outside this repository.
4. 21 gaps are listed in daewoo.json `gaps`; the search hints there are for people, not facts.
