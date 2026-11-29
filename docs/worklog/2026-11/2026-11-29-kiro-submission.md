# 2026-11-29 Kiro 활용 기록 구조 도입

관련: 브랜치 chore/kiro-submission, docs/kiro/README.md

Kiro 활용 증거를 산출물 근거로 정리하는 문서(docs/kiro)를 추가함.

## 문제
- Kiro 활용 증거가 `.kiro`, `docs/DEVLOG.md`, 커밋에 흩어져 있음
- 평가 기준이 "Kiro 기능을 깊이 활용한 증거"를 요구하는데 한 곳에서 볼 문서가 없음

## Why
- 제출 마감이 12월 5일(토) 07:00 KST임
- 심사위원이 파일 단위 근거를 바로 확인해야 함

## How
- 안 A: README에 직접 서술. 한 파일로 끝남 / README가 길어짐
- 안 B: docs/kiro 별도 문서 + README 링크. 기능별 근거 표 구성 가능 / 문서 하나 추가
- 결정: 안 B. 이유: 기능별로 파일 근거를 표로 정리할 수 있음

## 한 것
- docs/kiro/README.md 작성: 스펙 3, 스티어링 7, 훅 6, MCP 1(도구 6), property-based test 3파일
- 문제 사례는 docs/DEVLOG.md의 기록만 인용함
- README에 링크 추가

## 가설
- 기능별 근거 표가 있으면 심사위원이 Kiro 활용 깊이를 짧은 시간에 파악함
- 기각 조건: 심사 피드백에서 Kiro 활용 근거 부족이 지적됨

## 검증
- 문서의 수량(스티어링 4+3, 훅 4+2)은 저장소 파일로 대조함
- 심사위원 반응은 미검증

## 다음
- vibe coding 항목 작성(사람이 답해야 함)
- 공개 전환 전 점검 항목 처리
