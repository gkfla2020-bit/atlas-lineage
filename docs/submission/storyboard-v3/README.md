# 데모 스토리보드 v3 (2026-12-03)

v2(`docs/design/storyboard/v2.md`)를 대체하지 않고 옆에 둠. v3는 영상 대본 v7(`docs/submission/video-script-v7.md`, PR #159)의 시간 순서(1998 정점 → 1999 NO CARRIER → ATDT 2026 → 한화오션 검색 → 1998 터미널 → 원문 → Kiro 규칙 → 마무리)를 손그림 컷 22개로 옮긴 것.

- 그림은 연출 지시용 손그림 일러스트(제품 캡처가 아니므로 `docs/design/` 대신 여기에 둠). 화면 속 글자는 녹화 때 실제 제품 화면으로 대체하며, 그림의 글자를 그대로 자막이나 화면에 쓰지 않음.
- 총 길이 2:50(규정 3:00 미만).
- 아래 "실제 화면 대조"는 2026-12-03에 `lib/terminal/engine.ts`의 `runCommand`(MCP `run_terminal_command`와 같은 엔진), `scripts/demo-blocked.ts`, `data/groups/daewoo.json`으로 확인함.

## 시트

| 컷 | 시트 |
|---|---|
| C01-C04 | ![C01-C04](c01-c04.jpg) |
| C05-C08 | ![C05-C08](c05-c08.jpg) |
| C09-C12 | ![C09-C12](c09-c12.jpg) |
| C13-C16 | ![C13-C16](c13-c16.jpg) |
| C17-C20 | ![C17-C20](c17-c20.jpg) |
| C21-C22 | ![C21-C22](c21-c22.jpg) |

## 컷 목록과 실제 화면 대조

| 컷 | 시간 | 장면 | 실제 화면·근거 | 대조 |
|---|---|---|---|---|
| C01 | 0:00-0:08 | 1998 대우 빌딩 야경, "41 affiliates" | `sed` 기사 발췌 "1998년 대우그룹은 41개 계열사, 396개 해외법인" | 수정: 1998 장면 빌딩 위 Hanwha·POSCO·Mirae Asset 라벨은 1998년 소유처럼 읽힘. 빼거나 "2026" 표시로 분리 |
| C02 | 0:08-0:17 | 크레인 다운, 같은 자막 | 위와 같음 | 일치 |
| C03 | 0:17-0:25 | 오늘 이름 명판 3개 | 데이터의 현재 이름 Hanwha Ocean, POSCO International, Mirae Asset Securities | 일치 |
| C04 | 0:25-0:33 | ATZ · OK · ATDT 1998 | `lib/terminal/session.ts` 접속 줄 | 일치 |
| C05 | 0:33-0:40 | 메인 메뉴, 3 입력 | `lib/terminal/navigation.ts` MAIN_MENU 8개 항목 | 수정: "NFTC 37" → "KFTC 37" |
| C06 | 0:40-0:49 | 1999 워크아웃 12곳 | `STORY 1999` 출력: "1999 - 12 NAMED IN THIS EVENT", 8곳 + "+4 more", 1999-08-26 | 일치 |
| C07 | 0:49-0:55 | NO CARRIER | `STORY 1999` 마지막 줄 "NO CARRIER  ATDT 2026 to redial" | 일치 |
| C08 | 0:55-1:02 | ATH0 · ATDT 2026 · F5 | `DialRing.tsx` "ATH0", F5 = TO 2026 | 수정: "ATHO"(알파벳 O) → "ATH0"(숫자 0) |
| C09 | 1:02-1:10 | 2026 화면에서 Hanwha Ocean 검색 | 웹 검색 결과 | 녹화 때 실제 결과 문구 사용 |
| C10 | 1:10-1:18 | 패널, "Read it in the 1998 terminal ▸" | `frontend/components/atlas-2026/data/lineage.ts` 버튼 문구, "Record log", "Still here" | 버튼 일치. 패널 머리말은 실제 화면 사용 |
| C11 | 1:18-1:25 | ARTICLES 목록 | `ARTICLES Hanwha Ocean` 출력: 10줄, 기사 날짜 있음, 2023-04-27 공정위 승인 줄 포함 | 수정: 그림은 6줄이고 2번·5번 문구가 실제와 다름. 실제 화면 캡처로 대체 |
| C12 | 1:25-1:40 | WHOIS, YEAR BY YEAR | `WHOIS Hanwha Ocean` 출력: "Owner changes: 2 · 1998–2023 (25 yrs)", 1999·2000·2001·2015·2023 | 일치 |
| C13 | 1:40-1:47 | SOURCE sed-13680252 | 제목 "한화오션 출범에…조선 삼국지 ‘인재 삼고초려’ 시작 [biz-플러스]", 2023-05-24, "source opened" | 일치(제목 끝 "[biz-플러스]"는 실제 화면 그대로) |
| C14 | 1:47-1:54 | 마이크로필름 원문 | 같은 기사 2023-05-24 | 일치 |
| C15 | 1:54-2:00 | 기록 빈칸 | `GAPS` 출력: "ARCHIVE GAPS :: 23 ITEMS BEING VERIFIED", "Korea 21 + U.S. 2", 15번 "Seoul Economic Daily article of August 2001 on the shipyard's workout exit" | 수정: 그림의 "1999 FOUND / 2001 NOT FOUND" 표는 제품에 없는 화면. 실제 GAPS 15번을 확대 |
| C16 | 2:00-2:08 | steering 규칙 1 | `.kiro/steering/journalism-grounding.md` 10행 "## 1. Every factual claim needs an accepted source" | 수정: 그림의 "needs a Seoul Economic Daily source"는 실제 제목과 다르고 허용 출처를 좁혀 말함 |
| C17 | 2:08-2:15 | 차단 데모 | `npx tsx scripts/demo-blocked.ts`: "1. Yonhap excerpt pasted into evt-1998-ssangyong: BLOCKED (wire-excerpt)", "2. event without a source: BLOCKED (no-sources)" | 일치(그림은 줄임) |
| C18 | 2:15-2:21 | 속성 테스트, Kiro MCP | `tests/archivist/guard.test.ts` `numRuns: 500`. MCP 도구는 `validate_lineage`, `search_archive`, `trace_affiliate`, `list_gaps`, `check_i18n`, `run_terminal_command` | 수정: 그림의 `fetch_event_by_id event_000127`과 표는 없는 도구·ID. 실제 호출(예: `trace_affiliate`) 화면으로 대체 |
| C19 | 2:21-2:30 | 웹과 SSH 같은 화면 | 웹 터미널, `ssh -p 1998 guest@127.0.0.1`(BBS는 로컬 전용) | 수정: 메뉴 "NFTC" → "KFTC". SSH 화면은 사람이 직접 캡처 |
| C20 | 2:30-2:39 | 숫자 18 · 87 · 83 · 21 | `daewoo.json`: affiliates 18, events 87, sources 83, gaps 21(한국). 화면 GAPS는 미국 포함 23 | 일치. 자막은 "GAPS IN KOREA" 유지 |
| C21 | 2:39-2:46 | 3D 와이드, 1998 → 2000 → 2023 | WHOIS 연표 2000 분할, 2023-05-23 한화 인수 | 일치 |
| C22 | 2:46-2:50 | 타이틀 카드 | al.sedaily.ai, Seoul Economic Daily, MIT 라이선스 | 일치 |

## 녹화 전 미확인

- C09·C10 웹 패널 문구: 이번 대조에서는 코드의 버튼 문구만 확인함. 화면 전체는 녹화 때 확인.
- C18 Kiro IDE에서 MCP를 실제로 호출한 화면: 아직 캡처한 적 없음. 호출이 안 되면 컷을 터미널 실행 화면으로 교체.
- C19 SSH 화면: 사람이 로컬에서 접속해 캡처해야 함.
- 1998 빌딩 그림(C01·C02·C08)은 일러스트이며 실제 대우 사옥의 사진이나 묘사가 아님. 영상에서 사진처럼 보이게 쓰지 않음.
