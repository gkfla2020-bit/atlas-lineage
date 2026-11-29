# design: 시안 작업

시안을 많이, 빠르게 만들고 버전별로 쌓아 비교하기 위한 폴더임.

## 한 시안의 작업 순서

1. 브랜치 생성: `git switch -c design/<주제>-v<번호> origin/main`
2. 로컬에서 수정하며 확인: `npm run dev` (http://127.0.0.1:3998)
3. 캡처: `npm run shot -- <주제> v<번호>`
4. 기획서 작성: `_TEMPLATE.html`을 `<주제>/v<번호>/plan.html`로 복사해 채움
5. PR 생성: 변경 요약, Before/After 이미지, 기획서 링크를 본문에 넣음

## 폴더 구조

```
docs/design/
  _TEMPLATE.html            기획서 틀
  _references/              리서치·레퍼런스 보관
  <주제>/v1/plan.html       시안 기획서
  <주제>/v1/before/*.png    main 기준 캡처 (npm run shot 생성)
  <주제>/v1/after/*.png     시안 캡처
  <주제>/v2/ ...            다음 버전
```

## npm run shot

- 사용법: `npm run shot -- <주제> <버전> [--path /] [--click 텍스트] [--wait 1500] [--no-before]`
- 서버 기동과 종료, main 체크아웃을 스스로 처리함. 명령 한 줄이면 됨
- Before: `origin/main` 임시 worktree에서 캡처함. 첫 실행에 `npm ci`로 약 10초 더 걸림
- After: 현재 작업 폴더에서 캡처함. 3998 포트에 서버가 이미 떠 있으면 그 서버를 사용함
- 화면 크기: 데스크톱 1440x900, 모바일 390x844
- 접속 애니메이션은 SKIP 버튼을 눌러 건너뜀
- 화면 전환은 `--click`으로 지정함. 여러 번 쓸 수 있고 순서대로 누름
  - 예: `npm run shot -- hero v2 --click "2026 ATLAS"`
- 소요 시간: 약 40초(2026-11-29 측정, Before 포함)

## 규칙

- 같은 주제의 시안은 버전 번호를 올려 쌓음. 지난 버전은 지우지 않음
- 기획서 문체는 `docs/worklog/README.md`를 따름
- PNG는 커밋함. 저장소가 무거워지면 외부 보관으로 전환함(미정)
- 레퍼런스는 `_references/`에 파일명 `YYYY-MM-DD-이름.md`로 링크, 출처, 가져올 요소를 적음
