# Tasks: 03 Grounded AI Archivist

> Status 2026-11-30, re-checked 2026-12-03: built and deployed through a serverless endpoint (see "Revision 2026-11-30" in `design.md`). Open: 6.1 until the panel is confirmed in a browser. Deviations are written on the lines they concern (facts reuse the compiler, the cache drift test checks hash, events and numbers instead of recompiling).
>
> Boxes: `[x]` built and checked here, `[~]` built differently or in part, `[-]` not built on purpose, `[ ]` open. Group boxes follow the worst box inside them.

- [x] 0. Contract (added 2026-11-30, so frontend, handler and model adapter can be built in parallel)
  - [x] 0.1 `lib/archivist/contract.ts`: request/response/error types, `parseAskRequest`, `ArchivistLLM`, `FakeLLM`
  - [x] 0.2 `tests/archivist/contract.test.ts`
  - _Requirements: 3.1, 4.3, 7.1_
- [x] 1. Facts
  - [x] 1.1 `lib/archivist/facts.ts`: facts from the compiler's cited sentences (en, ko). Deviation from the design: retrieval reuses `compose.ts`, so facts cover what the compiler already answers (events and successors); membership and chairman facts are not built
  - _Requirements: 1.1, 2.1_
- [~] 2. Grounded compiler
  - [~] 2.1 `lib/archivist/compiler.ts` (the compiler lives in `lib/archivist/compose.ts`; not renamed or restructured to the design): entity linking, intents, year filter, ranking, notices
  - [x] 2.2 Write property test for **Property 8** (answers fully cited) in `tests/archivist/compiler-properties.test.ts` (400 random questions, en and ko)
  - [x] 2.3 Write property test for **Property 9** (unknown subjects not answered), same file (300 random strings with no archive name, keyword or year)
  - _Requirements: 1.1–1.5, 2.1–2.3_
- [x] 3. Citation guard and LLM adapter
  - [x] 3.1 `lib/archivist/guard.ts` (+ `prompt.ts`)
  - [x] 3.2 Write property test for **Property 5** (guard) in `tests/archivist/guard.test.ts`
  - [x] 3.3 Bedrock Converse adapter in `backend/api/bedrock.ts` (not `lib/`: steering keeps the AWS SDK out of the isomorphic archivist), off unless `ARCHIVIST_LLM=bedrock`; `FakeLLM` in `contract.ts`. Live call checked 2026-11-30: 2.9 s (en), 3.9 s (ko), 717-884 tokens, guard accepted
  - _Requirements: 3.1–3.4_
- [x] 4. API endpoint and limits (revised: Lambda, see design "Revision 2026-11-30")
  - [x] 4.1 `backend/api/ask.ts` (Lambda entry) and `backend/api/handle.ts`: validation, rate limit, token budget, compiler fallback. Cache and the model path are not wired yet (need tasks 1, 3, 5)
  - [x] 4.2 Tests: 429 + Retry-After, 500-character limit, fallback when the model path fails or is rejected (`tests/archivist/handle.test.ts`)
  - [x] 4.3 `scripts/deploy/back-setup.sh` and `back.sh`. Run on 2026-11-30: role, function `atlas-lineage-ask` (model path off), reserved concurrency 5, Function URL created. Function URL checked: POST 200 in 0.5 s, GET 405, 413 over 500 characters, 429 after the tenth request in a minute. Still open: the CloudFront `/api/*` behavior (script `scripts/deploy/back-route.sh` written, not run: it changes the live distribution), turning the model path on (set `BEDROCK_MODEL_ID`), budget alert (waived)
  - _Requirements: 4.1–4.4_
- [x] 5. Cache
  - [x] 5.1 `scripts/build-cache.ts` → `data/cache/answers.json`: 17 representative questions in `lib/archivist/questions.ts` (33 entries after de-duplication, en and ko). Built 2026-11-30 with the model path on: 20 entries worded by the model and accepted by the guard, 13 rule-based (refusals, and answers the guard rejected). The model id is read from the environment, not stored
  - [x] 5.2 Drift test, deviating from the design: model-worded entries cannot be recompiled, so `tests/archivist/cache.test.ts` checks that the cache hash equals the current archive, rule-based entries equal the compiler, and model-worded entries cite only the compiler's events and add no number. The function ignores a cache built from a different archive (5.2). A cache hit answers in about 0 ms in the bundle
  - _Requirements: 5.1–5.3_
- [~] 6. UI
  - [~] 6.1 Archivist panel: calls `/api/ask` first and shows a mode label (model-worded / archive's own sentences / offline); the existing chips and citations are kept. Not checked in a browser against a live endpoint
  - [x] 6.2 Offline fallback in the browser with an "offline archivist" label (`lib/archivist/client.ts`, `tests/archivist/client.test.ts`)
  - [x] 6.3 Terminal `ASK` uses the same compiler, footnote citations with URLs (already in `lib/terminal/engine.ts`; `tests/terminal/ask-citations.test.ts` added 2026-11-30). The terminal stays rule-based, as the README says
  - _Requirements: 1.2, 6.1, 6.2_
- [x] 7. Enable Bedrock. Approved and turned on 2026-11-30 (model id set on the function, not in the repository; budget alert waived by the owner, see Requirement 7.4). Live evaluation through https://al.sedaily.ai/api/ask on 2026-11-30: 15 questions (7 answerable and 5 refusal cases from `tests/archivist/eval.test.ts`, 3 Korean) all behaved as expected; 9 of the 10 answerable questions were worded by the model and passed the guard, 1 fell back to the rule-based answer; refusals took about 0.1 s without a model call; model answers took 0.9 to 4.4 s. A prompt-injection question was answered from the records only. Not measured: load, cost per question
