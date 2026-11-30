# 출처 사이트 접근 조건 확인 (2026-11-23)

원문 해시(`source_hash`)를 만들려면 기사 페이지를 다시 받아야 한다. 그 전에 대상 사이트의
robots.txt와 이용약관만 확인했다. **기사 본문은 한 건도 받지 않았다.** 수집은 사람의 승인 뒤에 한다.

- 확인 방법: 사이트마다 `https://<host>/robots.txt`를 1회 요청했다(일반 브라우저 UA). 약관은 찾을 수
  있는 페이지만 1회 열었다.
- 확인 시각: 2026-11-23 KST

## robots.txt

| 사이트 | 결과 | 일반 UA(`*`) 차단 경로 | AI·크롤러 관련 | Crawl-delay |
|---|---|---|---|---|
| www.ftc.go.kr | 200 | `/www/search.do*`만 차단 | 별도 규칙 없음 | 없음 |
| www.sedaily.com | 200 | `/_TP/` `/_CP/` `/_CT/` `/search` | 검색·사용자 요청형 봇(Googlebot, Claude-User, ChatGPT-User 등)은 같은 허용. 학습형 봇(GPTBot, ClaudeBot, CCBot 등)은 전체 차단 | 없음 |
| en.sedaily.com | 200 | `/api/` `/private/` `/search` `/*?embed=` 등 | 주요 봇별로 같은 규칙 | 없음 |
| www.hankookilbo.com | 200 | `/search` `/api` `/auth` `/mypage` 등. 기사 경로는 허용 | 머리말에 "사전 서면 허락 없이 AI 학습·LLM 개발 목적 크롤링 금지" 취지 명시. AI 봇 다수 전체 차단 | 없음 |
| www.imaeil.com | 200 | `/wcms_ad.php` `/api.php` | 별도 규칙 없음 | 없음 |
| n.news.naver.com | 200 | **`/` 전체 차단** | AI 학습·RAG 목적 봇 접근 엄격 금지 명시 | 없음 |
| www.sec.gov (EDGAR) | 200 | `/search/` `/admin/` `/user/*` 등 사이트 관리 경로만 차단. 공시 경로 `/Archives/edgar/data/`는 허용 | 별도 규칙 없음. SEC 공정 접근 규칙: 이름·연락처를 밝힌 User-Agent 필수, 모든 기계 합쳐 초당 10회 이하 | 없음 |
| www.hankyung.com | 200 | `/api/` `/print/` `/article/download/` 등. 기사 경로는 허용 | SEO 봇 일부 전체 차단. 이전 열람 시 봇 확인 화면(Cloudflare)이 떴음 | 없음 |

## 이용약관·저작권 정책 (확인한 것만)

| 사이트 | 확인한 페이지 | 요지(의역) |
|---|---|---|
| en.sedaily.com | `/terms` 3조·4조 | 모든 콘텐츠는 저작권 보호 대상이고 사전 서면 허락 없이 복제·배포할 수 없다. 읽기·링크 공유 같은 개인 비상업 이용은 허용. **허락 없이 자동화 도구로 데이터를 추출하지 말 것.** |
| www.hankookilbo.com | `/company/copyright/info` | 기사·사진 등 저작권은 한국일보에 있고, 사용하려면 DB저작권팀에 사용 신청을 해야 한다. |
| www.sedaily.com (국문) | 찾지 못함 | 국문 약관 페이지 주소를 확인하지 못했다. 같은 회사이므로 영문판 약관과 같은 취지로 보되, 확인이 필요하다. |
| www.ftc.go.kr | 찾지 못함 | 저작권 정책(공공누리 유형) 페이지를 이번에 찾지 못했다. 게시물별 공공누리 표시를 확인해야 한다. |
| imaeil.com, naver, hankyung | 확인하지 않음 | 다음 차례에 확인. |

## 판단과 제안 (승인 필요)

1. **네이버 뉴스(n.news.naver.com)는 수집하지 않는다.** robots.txt가 전체를 막는다.
2. **en.sedaily.com·www.sedaily.com:** robots.txt는 기사 경로를 허용하지만, 영문판 약관은 허락 없는
   자동 추출을 금지한다. 원문 해시를 만들려면 서울경제 내부 승인(또는 사내 아카이브 사용)이 먼저다.
3. **한국일보:** 기사 경로는 허용이지만 AI·자동 수집에 대한 사전 서면 허락 요구가 있다. 해시 목적이라도
   사람 승인 없이 수집하지 않는다.
4. **공정위:** robots.txt상 게시물 경로는 허용이다. 공공누리 유형을 확인한 뒤, 게시물 2건만 초당 1회 이하로
   받는 안을 제안한다.
5. **한국경제:** 봇 확인 화면이 뜨므로 통과·우회하지 않는다. 사람이 직접 열어 확인한다.
6. 수집하더라도 원문 전문은 저장소에 넣지 않는다. 해시와 200자 이내 발췌만 남긴다.

이 표는 사이트 정책만 담는다. 법적 판단은 아니며, 최종 판단은 서울경제 담당자가 한다.

## SEC EDGAR (2026-11-23 추가, 미국 비교군 수집 승인 뒤)

- 승인: 부국장님 측 2026-11-23. 대상 10개사(Apple, Microsoft, Amazon, Berkshire Hathaway, Walmart, Enron, WorldCom, Lehman Brothers, Blockbuster, Eastman Kodak).
- 접근 방법(`tools/collect-sec.ts`): User-Agent `ATLAS-Lineage <연락처 메일>`(환경변수 `SEC_USER_AGENT`, 저장소에 넣지 않음), 요청 간격 1.1초(초당 1회 이하, SEC 한도의 1/10), 회사별 공시 목록(`data.sec.gov/submissions`) → 필요한 문서만.
- SEC 공시는 미국 정부 공개 자료다. 그래도 공시 **전문은 저장소에 넣지 않는다.** 받은 문서는 `.cache/sec/`(gitignore)에만 두고, 저장소에는 200자 이내 발췌·발췌 해시·원문 해시(받은 바이트의 sha256)·주소·열람일만 남긴다.
- 발췌 대조: `npx tsx tools/collect-sec.ts seal`이 받은 원문(HTML·SGML 태그 제거, 공백 정리)에서 발췌를 글자 그대로 찾는다. 2026-11-23 결과 37건 중 37건 일치.
