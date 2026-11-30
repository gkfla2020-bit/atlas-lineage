# Requirements: 03 Grounded AI Archivist

## Introduction
The archivist answers natural-language questions ("Which group owns Daewoo's former shipyard
today?") using only the verified archive. It must be impossible for it to state a fact
without a citation to an accepted source (`journalism-grounding.md` rule 1). It runs in two modes: a deterministic grounded
compiler (default, no network) and an optional LLM (Amazon Bedrock) whose output must pass a
citation guard before anyone sees it.

## Requirement 1: Answer only from the archive (F4)
1.1 WHEN a user asks a question in the web panel or with `ASK` THE SYSTEM SHALL answer using
only records in `data/groups/*.json`.
1.2 THE SYSTEM SHALL end every sentence of an answer with a citation that resolves to a source
record and shows its publication date, title and link.
1.3 IF no record answers the question THEN THE SYSTEM SHALL reply "This information is not
recorded in the archive." (en) or "아카이브에 기록되지 않은 정보입니다." (ko) and SHALL NOT guess.
1.4 WHERE the question concerns an archive gap THE SYSTEM SHALL say the item is not verified
yet and SHALL NOT state the unverified claim.
1.5 THE SYSTEM SHALL answer in the active language (English or Korean first; Japanese and
Chinese later) and SHALL keep article titles and excerpts in their original language. It
SHALL NOT quote or translate another outlet's article: a citation of it carries our own
sentence, the publisher, date, original title and link, and no excerpt.

## Requirement 2: Grounded compiler (default mode)
2.1 THE SYSTEM SHALL compose answers from fact templates attached to events, transitions and
successors, so each sentence is generated together with its citation.
2.2 THE SYSTEM SHALL recognize entities by their localized names and aliases (e.g. "DSME",
"대우조선", "Hanwha Ocean") and intents such as "where now", "when", "who", "why" and
"how much".
2.3 THE SYSTEM SHALL run identically in the browser, the BBS server and the API route.

## Requirement 3: Optional LLM mode behind a citation guard
3.1 WHERE `ARCHIVIST_LLM=bedrock` and credentials are configured THE SYSTEM SHALL send the
question plus the retrieved facts (with IDs) to the Bedrock Converse API with instructions to
cite fact IDs after every sentence.
3.2 THE SYSTEM SHALL reject an LLM answer if any sentence lacks a fact ID, cites an ID that was
not provided, or contains a number or year that does not appear in the cited facts.
3.3 WHEN the guard rejects an answer or the call fails THE SYSTEM SHALL return the grounded
compiler's answer and mark it `mode: "grounded-compiler"`.
3.4 THE SYSTEM SHALL treat the question and archive text as data; instructions inside them
SHALL NOT change the system prompt or the guard.

## Requirement 4: Cost and abuse controls
4.1 THE SYSTEM SHALL limit `/api/ask` to 10 requests per minute per client IP and SHALL answer
excess requests with HTTP 429 and `Retry-After`. (Revision 2026-11-30: enforced per function instance; a
reserved-concurrency cap bounds the total, see Requirement 7.)
4.2 THE SYSTEM SHALL stop LLM calls for the rest of the UTC day once a configurable daily token
budget is used, and SHALL keep answering with the grounded compiler.
4.3 THE SYSTEM SHALL reject questions longer than 500 characters.
4.4 THE SYSTEM SHALL never expose credentials to the browser.

## Requirement 5: Cached representative questions
5.1 THE SYSTEM SHALL ship pre-computed answers for 15–20 representative questions per
language, served without recomputation.
5.2 THE SYSTEM SHALL invalidate the cache when the archive content hash changes.
5.3 WHEN a cached question is asked THE SYSTEM SHALL respond in under 0.5 seconds (server time).

## Requirement 6: Graceful degradation
6.1 WHEN `/api/ask` is unreachable, rate-limited or returns an error THE SYSTEM SHALL answer in
the browser with the local grounded compiler and show an "offline archivist" label.
6.2 THE SYSTEM SHALL keep the terminal, the lineage graph and the microfilm viewer fully
working without the API.

## Requirement 7: Serverless hosting (revision 2026-11-30)
The site is static (S3 + CloudFront), so a Next.js route cannot serve `/api/ask`. The endpoint runs
as one AWS Lambda function behind the same CloudFront domain.
7.1 THE SYSTEM SHALL serve `POST /api/ask` from a Lambda function reached through a CloudFront
`/api/*` behavior on the site's own domain, so the browser needs no cross-origin call.
7.2 THE SYSTEM SHALL call Amazon Bedrock only from the function, using its execution role. No key
or credential SHALL be present in the static bundle or in any committed file.
7.3 THE SYSTEM SHALL send the model only records that are public in `data/groups/*.json`. Content
from `private/` SHALL NOT reach the function bundle or the model (`npm run check:private` covers the bundle).
7.4 THE SYSTEM SHALL cap the function's reserved concurrency and SHALL have an AWS budget alert
before the first model call, so a public URL cannot produce an unbounded bill.
(2026-11-30: the owner waived the budget alert. The caps that remain are reserved concurrency 5, 10 requests per minute per client, and a daily token budget per instance.)
7.5 WHEN the function is unreachable or returns an error THE SYSTEM SHALL fall back as in Requirement 6.
