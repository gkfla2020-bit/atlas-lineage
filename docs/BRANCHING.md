# 브랜치와 CI 규칙

여러 작업자가 같은 저장소에서 디자인 시안을 병행하며 서로 어긋나지 않게 하기 위한 규칙임.

## 흐름

- 기준 브랜치는 `main` 하나임. `develop` 같은 중간 브랜치는 두지 않음.
- 모든 작업 브랜치는 최신 `origin/main`에서 분기함.
- 병합은 PR로만 하며, CI(`.github/workflows/ci.yml`) 통과가 조건임.
- `main`에 직접 push하지 않음. (GitHub 브랜치 보호 설정은 미확인이며, 규칙으로 지킴)

```
git fetch origin
git switch -c design/hero-v2 origin/main
```

## 브랜치 이름

형식: `<종류>/<주제>` (소문자, 영문, 숫자, 하이픈)

| 종류 | 용도 | 예 |
|---|---|---|
| `design/` | 디자인 시안. 같은 주제의 여러 안은 번호로 구분 | `design/hero-v1`, `design/hero-v2` |
| `feat/` | 기능 추가 | `feat/terminal-engine` |
| `fix/` | 버그 수정 | `fix/bbs-input-lock` |
| `chore/` | CI, 문서, 설정 | `chore/ci-setup` |
| `handoff/` | 인수인계 | `handoff/<이름>-<MMDD>` |

## 시안 작업

- 시안 작업 순서, 캡처(`npm run shot`), 기획서 틀은 [docs/design/README.md](design/README.md)를 따름.

- 시안 하나는 브랜치 하나, PR 하나로 둠. PR 본문에 Before/After 이미지와 기획서 링크를 넣음.
- 채택하지 않은 시안 PR은 닫고 브랜치를 삭제함. 필요하면 PR 본문에 사유를 남김.
- 병합된 브랜치는 삭제함. PR 본문 이미지는 브랜치 이름이 아니라 커밋 SHA 주소를 써서 삭제 후에도 보이게 함.
- 같은 파일을 여러 시안이 건드리면 충돌하므로, 병합 전 `git fetch` 후 최신 `origin/main`을 반영함.

## 로컬 확인

```
npm install        # 처음 한 번, 의존성이 바뀌면 다시 (npm ci 도 가능)
npm run dev        # http://127.0.0.1:3998
npm run verify:fast # 타입 검사와 테스트만(약 9초). 수정하면서 자주 돌림
npm run verify      # CI와 같은 전체 검증(약 35초)
```

시안 둘을 동시에 띄워 비교할 때는 브랜치별 작업 폴더(worktree)를 저장소 밖에 만들고 포트를 다르게 함.

```
git worktree add ../atlas-lineage-hero-v2 design/hero-v2
cd ../atlas-lineage-hero-v2 && npm ci
npx next dev -H 127.0.0.1 -p 3999
```

정리: `git worktree remove ../atlas-lineage-hero-v2`

## CI가 확인하는 것

작업 3개를 병렬로 돌림: `typecheck`, `test`(단위 테스트, 데이터 검증, i18n, `.gitignore` 가드, 비공개 자료 점검), `build`.
`npm run verify`가 같은 항목을 한 번에 돌리고, `npm run verify:fast`는 타입 검사와 테스트만 돌림.

- 문서만 바꾼 PR도 CI가 돎. `check:private`가 문서 내용까지 검사하기 때문임.
- draft PR은 건너뜀. 리뷰 준비가 되면 Ready for review로 바꿈.
- 같은 브랜치에 새로 push하면 이전 실행은 자동 취소됨.
- `verify:sources`(외부 사이트 대조)는 네트워크에 의존하므로 CI에 넣지 않음.
- `npm run test:private`는 저장소 밖 비공개 폴더가 필요하므로 CI에 넣지 않음. 로컬에서만 돌림.
