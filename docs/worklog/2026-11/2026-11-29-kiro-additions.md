# 2026-11-29 Kiro 설정 보강과 스펙 04 초안

관련: 브랜치 chore/kiro-additions, .kiro/specs/04-terminal-to-dashboard-continuity

화면 카피 규칙(steering), 저장 시 타입 검사(hook), 스펙 04의 요구사항을 추가함.

## 문제
- 화면 카피에 근거 없는 문구가 들어갈 수 있으나 이를 막는 규칙이 없음
- 컴포넌트를 저장해도 타입 오류는 CI에서야 드러남
- `TO 2026`을 실행하면 터미널에서 본 회사와 무관하게 2026 화면이 같은 기업으로 열림

## Why
- 평가가 Kiro 기능의 깊고 다양한 활용과 실험 과정을 요구함
- 스펙 방식과 스펙 없이 진행한 방식(첫 화면 v1)을 비교할 대상이 필요함

## 한 것
- .kiro/steering/design-copy-rules.md 추가(파일 매칭: components, app, docs/design, README)
- .kiro/hooks/typecheck-ui-on-save.json 추가
- .kiro/specs/04-terminal-to-dashboard-continuity/requirements.md 작성. design과 tasks는 비워 둠
- docs/kiro/README.md의 수량 갱신: 스펙 4, 스티어링 8, 훅 7

## 가설
- 같은 규모의 기능을 스펙으로 진행하면 스펙 없이 진행한 첫 화면 v1보다 도중 발견하는 문제가 줄어듦
- 기각 조건: 도중 발견 문제 수나 되돌린 횟수가 v1과 같거나 많음

## 검증
- 로컬 npm run verify 통과
- 새 훅과 스티어링이 실제로 무엇을 잡았는지는 미검증(아직 발동 기록 없음)
- 스펙 04의 design, tasks, 구현은 Kiro에서 진행 예정. 비교 기록(소요 시간, 문제 수, 되돌린 횟수)을 남김

## 다음
- Kiro에서 스펙 04의 design과 tasks를 생성하고 구현
- 결과를 첫 화면 v1과 같은 항목으로 비교해 docs/kiro에 반영
