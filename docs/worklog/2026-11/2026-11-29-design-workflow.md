# 2026-11-29 디자인 시안 작업 흐름 도입

관련: 브랜치 chore/design-workflow, docs/design/README.md

시안을 빠르게 만들고 PR에서 바로 비교하도록 캡처 명령과 기획서 틀을 추가함.

## 문제
- PR 템플릿에 Before/After 표만 있고 이미지를 만드는 수단이 없음
- 시안 버전을 쌓을 폴더와 기획서 틀이 없음
- 레퍼런스를 보관할 위치가 없음

## Why
- 목적은 많은 시안을 빠르게 만들고 팀장이 PR에서 바로 확인하는 것임
- 빌드·서버 실행 같은 절차는 작업의 본질이 아님

## How
- 안 A: 캡처를 수작업으로 진행. 도구 추가 없음 / 시안마다 반복 작업, 조건이 달라 비교 불가
- 안 B: `npm run shot` 한 줄로 main(Before)과 현재(After)를 자동 캡처. 조건 통일, 수작업 제거 / Playwright 의존성 추가
- 결정: 안 B. 이유: 비교 조건이 같아지고 시안당 작업이 명령 한 줄로 줄어듦

## 한 것
- scripts/shot.ts, `npm run shot` 추가. 서버 기동, main 임시 worktree, 종료까지 자동 처리
- playwright 1.65.1 devDependency 추가
- docs/design/ 추가: README, _TEMPLATE.html(기획서), _references/README
- PR 템플릿 개정(Before/After 이미지, 기획서 링크), docs/BRANCHING.md에 링크 추가
- 임시 worktree에서 `npm ci` 사용. Turbopack이 저장소 밖 심볼릭 링크를 거부해 변경함

## 가설
- 캡처를 자동화하면 시안당 PR 준비 시간이 줄어듦
- 기각 조건: 시안 3개를 만든 뒤에도 캡처·기획서 작성이 병목으로 남음

## 검증
- `npm run shot -- _smoke v0 --click "2026 ATLAS"` 성공. 36초, Before/After 각 데스크톱·모바일 2장
- 접속 애니메이션 중간에 찍히는 문제를 SKIP 클릭으로 해결
- GitHub Actions 실행은 PR 생성 후 확인 예정
- 팀원 사용성은 미검증

## 다음
- 첫 시안 주제 결정 후 시범 적용
- PR 이미지 용량이 커지면 외부 보관 전환 여부 결정
