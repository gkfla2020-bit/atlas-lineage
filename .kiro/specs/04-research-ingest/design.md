# Design: 04 Research Ingest

**Status:** approved by the product owner on 2026-11-23, with that day's later decisions on
official records and other outlets' excerpts folded in; amended on 2026-11-23 for the 08:55
decision (other outlets' citations carry no excerpt; the `rights` gate is removed); re-approved
by the product owner on 2026-11-23 after that amendment.

Requirements: `requirements.md` (approved 2026-11-23). Rules: `.kiro/steering/research-data.md`
and `journalism-grounding.md` rule 1.

## Overview

```mermaid
flowchart LR
  subgraph R[Research dir, outside the repository]
    J[jsonl/module/*.jsonl]
    V[verify/module/열람확인.jsonl]
    RV[review verdicts *.jsonl]
    OT[outlet confirmation table]
  end
  J --> RD[read + dedupe]
  RD --> VA[validate rows]
  VA --> NO[normalize URLs]
  NO --> CL[classify sources]
  OT -->|--import-outlets| PR[data/verification/publishers.json]
  PR --> CL
  V --> GA[gate a b c]
  CL --> GA
  RV --> GA
  GA --> MP[map with data/ingest/daewoo-map.json]
  MP --> PL[plan: facts, cross-checks, gap hints]
  PL -->|check mode| RP[load report + buckets]
  PL -->|--write, verdicts present| WR[daewoo.json, ledger section, DEVLOG line]
  WR --> SV[spec 02 validator]
```

## Modules
| File | Role | Imports |
|---|---|---|
| `lib/ingest/exchange.ts` | Exchange row types, field rules, `validateRow()` | none |
| `lib/ingest/normalize.ts` | URL look-alike normalization with a change log | none |
| `lib/ingest/classify.ts` | Source class from publisher and kind; registry lookup | none |
| `lib/ingest/gate.ts` | Conditions (a), (b), (c); buckets 가 / 나 / 다 | none |
| `lib/ingest/map.ts` | The single mapping module: rows + mapping table → `lib/types.ts` records | `lib/types.ts` |
| `lib/ingest/report.ts` | Deterministic load report | none |
| `scripts/research/ingest.ts` | CLI and all file I/O: `--check` (default), `--write`, `--import-outlets`, `--worklist-dir` | Node |
| `scripts/check-public-files.mjs` | Public-file guard (`npm run check:public`) | Node |

The `lib/ingest/` modules have no DOM or Node imports (`tech.md`), so the app, the scripts and
the tests run the same code.

## Input
- `ATLAS_RESEARCH_DIR` or `--research-dir`. A path inside the repository fails with
  `RESEARCH_DIR_INSIDE_REPO`; a missing directory makes check mode print "skipped" and exit 0.
- Modules `A3, A2a, A2b, A1, A4, A3R, A2R`; types source, entity, event, relation, conflict,
  open_item, ui_convention. A missing file is allowed (A1 has no relation file). `A5` and
  `A5-*` IDs are excluded as `OUT_OF_SCOPE`.
- Duplicates across folders (A3R repeats A3; A2R repeats A2a and A2b): identical canonical JSON
  keeps one row; different content rejects every copy (`DUPLICATE_CONFLICT`).
- Opening checks: `verify/<module>/열람확인.jsonl` fields `id`, `결과`, `발췌 일치`, `열람 도구`.
- The SHA-256 of every input file goes into the report, so a run can be reproduced.

## Row validation (`exchange.ts`)
Codes: `BAD_JSON`, `MISSING_FIELD`, `BAD_ID`, `ID_TYPE_MISMATCH`, `BAD_ENUM`, `BAD_DATE`,
`DATE_PRECISION_MISMATCH`, `AFTER_CUTOFF`, `BAD_DATE_KIND`, `EXCERPT_TOO_LONG` (input limits
200 / 300), `URL_MISSING`, `BAD_URL`, `UNRESOLVED_REFERENCE`, `DUPLICATE_CONFLICT`,
`OUT_OF_SCOPE`. Validation never changes a row; normalization works on a copy.

## URL normalization (`normalize.ts`)
`normalizeUrl(value)` replaces U+2236 with `:` and U+00B7 with `.` in `source.url` only and
returns `{ value, changed }`; each change is logged as `{ id, before, after }`. `null`, `""`
and `"unknown"` are missing.

## Source classes (`classify.ts`)
| Class | Rule | Supports a fact |
|---|---|---|
| `sed` | news kind, written by Seoul Economic Daily | yes |
| `outlet` | news kind, written by any other outlet | only if the registry says `listed: true` |
| `official` | `court` kind, or `official_*` from the KFTC, DART or the Official Gazette | yes |
| `official-other` | any other `official_*` source: KRX KIND filings, other government agencies, filings copied to a company's own site, press releases | only if the registry says `accepted: true` |
| `other` | encyclopedia, academic, corporate, other | never; cross-checks and hints only |

The writing outlet comes from `publisher`: portal and archive tags are removed (`(다음 전재)`,
`(다음)`, `(아카이브)`), a wire tag names the writer (`(연합 전재)` → 연합뉴스, `(뉴시스)` →
뉴시스), and spelling variants resolve through the registry. For news the URL's domain never
decides the class. For filings the disclosure system decides, so the host is read to
recognise a DART or KRX KIND filing when the publisher field names the filing company, and
to tell it from a copy on the company's own site.

`official-other` acceptance follows `journalism-grounding.md` rule 1 (decided 2026-11-23):
disclosures, public notices, judgments and resolutions that KRX KIND or a government agency
publishes as required by law are `인정`; press releases and promotional material of
companies and public institutions, and company-site copies, are `불인정`. A person (or the
agent applying the rule, for the person to correct) records the value per row in the
confirmation table.

### Outlet registry (`data/verification/publishers.json`, committed)
```json
{
  "schemaVersion": 1,
  "outlets": [
    { "name": "한국일보", "variants": ["한국일보"], "listed": true, "confirmedAt": "YYYY-MM-DD" }
  ],
  "officialSources": [
    { "publisher": "대우건설(KRX KIND)", "kind": "official_filing", "host": "kind.krx.co.kr", "accepted": true, "confirmedAt": "YYYY-MM-DD" }
  ]
}
```
- Built only by `ingest --import-outlets <table.md>` from the person-filled table. Allowed cell
  values are `수록` / `미수록` and `인정` / `불인정`; any other value fails
  (`BAD_CONFIRMATION_VALUE`) and nothing is imported. An empty cell creates no entry, which
  means "확인 필요".
- `officialSources` entries are keyed by publisher as printed, kind and host, so accepting a
  company's KRX KIND filing never accepts that company's own site or press releases.
- It holds outlet names, listing and acceptance only: no people's names and no usage terms.
  The four official bodies are fixed in code. Check mode prints the diff; `--write` saves it.

## Verification evidence
1. Research opening check: verified means `결과 = 열림` and `발췌 일치 = 일치`.
   `verified_opened` is reported but never decides.
2. Repository check: every cited URL needs a passing record in
   `data/verification/sources.json` (spec 02 `verify:sources`: title, date and verbatim
   excerpt). For another outlet's citation the excerpt is read from the private research
   copy through a configured path, and only the result is written, never the excerpt text.
   Bot screens are not bypassed; such a page passes only with a person's record.
3. Person's re-check: `data/verification/human-checks.json` holds
   `{ url, excerptSha256, checkedAt, result: "match" | "mismatch" }` and no names. It is
   required for demo use of an excerpt over 125 code points (5.10) and for pages the script
   cannot fetch.

## Gate and buckets (`gate.ts`)
```ts
type Verdict = 'load_as_is' | 'load_after_fix' | 're_research';
interface GateResult { id: string; a: boolean; b: boolean | null; c: boolean; reasons: string[] }
type Bucket = 'ga' | 'na' | 'da-reopen' | 'da-search';
```
- (a) at least one cited source verified; (b) events only; (c) review verdicts (next section).
- Buckets for high and medium events, independent of (c), as in the 2026-11-23 preview:
  - **가** a verified source within its archive limit that supports a fact now: `sed`,
    `official`, or an `outlet` / `official-other` source the table marks `수록` / `인정`.
  - **나** otherwise, a verified `outlet` or `official-other` source whose table entry is
    still empty; the report names the outlets or bodies it waits for. Entries marked
    `미수록` or `불인정` never count.
  - **다-reopen** otherwise, a cited candidate source with a URL that is not usable yet (not
    opened, no excerpt, partial match, over the limit); the report lists source IDs and reasons.
  - **다-search** everything else (only `other` sources, or no URL).
- D1 = A: `--write` exits 1 with `NO_VERDICTS` while no verdict file exists.

## Review verdicts (shared with Bill X-Ray)
The research kit's shared review command (`parts/90`, section 2) asks each reviewer for an
issue table (location, issue type 1–10, recommended action) and three ID lists: "그대로 적재
가능", "보강 후 적재", "재조사 필요". The machine-readable form below, one line per judged row,
is used by both projects (product owner, 2026-11-23):

```json
{"type":"review_verdict","id":"A3-RVW-0001","row_id":"A3-EVT-0001","verdict":"load_as_is","issues":[],"action":null,"packet":"A3_검수.md","reviewer":"tool:gpt","reviewed_at":"YYYY-MM-DD"}
```

| Field | Values |
|---|---|
| `type` | `review_verdict` |
| `id` | `<module>-RVW-<four digits>`, like other exchange IDs |
| `row_id` | the exchange row judged, any type (ATLAS: SRC, ENT, EVT, REL; Bill X-Ray: CASE, DOC, EVI and so on) |
| `verdict` | `load_as_is` (그대로 적재 가능) · `load_after_fix` (보강 후 적재) · `re_research` (재조사 필요) |
| `issues` | issue numbers 1–10 from the shared review command |
| `action` | `delete` · `mark_unverified` · `re_research` · `null` (권고 조치) |
| `packet` | review packet file name |
| `reviewer` | tool or role label, never a person's name |
| `reviewed_at` | `YYYY-MM-DD` |

- File: `<research dir>/review/<module>_검수결과_<tool>.jsonl`, next to the Markdown result.
- A converter turns a Markdown-only result (the three ID lists) into verdict lines with empty
  `issues`.
- Combining reviews: a row passes (c) only if it has at least one verdict and every verdict is
  `load_as_is`.
- To get the lines directly, one sentence can be added to the review command's output format
  ("끝에 ```jsonl 블록으로 행마다 판정 한 줄"), so the kit's `extract_jsonl.py` reads it like
  other data blocks. That change belongs to the research kit. The product owner arranges the
  same format on the Bill X-Ray side; this repository does not touch Bill X-Ray.

## Mapping table (`data/ingest/daewoo-map.json`, committed)
A person writes or confirms it; the ingest only reads it.
```json
{
  "schemaVersion": 1,
  "entities": [{ "exchangeIds": ["<ENT id>", "<ENT id>"], "affiliateId": "<archive affiliate id>" }],
  "facts": [{
    "exchangeIds": ["<EVT id>", "<EVT id>"],
    "target": { "kind": "event", "id": "<new kebab-case event id>" },
    "title": { "en": "<editor text>", "ko": "<editor text>" },
    "summary": { "en": "<editor text>", "ko": "<editor text>" },
    "citations": [{ "source": "<SRC id>", "excerpt": null, "summary": null }],
    "confirmedAt": "YYYY-MM-DD"
  }],
  "crossChecks": [{ "exchangeId": "<SRC id>", "eventId": "<archive event id>" }],
  "gapHints": [{ "gapId": "<archive gap id>", "terms": ["<search term>"] }]
}
```
- There is no `rights` field: the gate of 2026-11-22 is removed (decision 7, 7.7).
- `citations[].source`: the research source row id. For an `outlet` citation it is the link
  to the private excerpt, and `excerpt` MUST be `null` (`OUTLET_EXCERPT_PUBLIC` otherwise).
- `citations[].excerpt`: for Seoul Economic Daily and official sources only, an optional
  verbatim part an editor chose (5.8), checked as a substring of the verified excerpt.
- `citations[].summary`: required for `outlet` citations (5.9): our own sentence in English
  and Korean, human-checked, stating no more than the private excerpt says.
- Rows describing the same fact in two modules (for example A3R-EVT-0009 and A2R-EVT-0004)
  map to one archive record that lists both IDs.
- Unmatched entities and events appear in the report with same-name candidates (6.2).

## Data model changes (`lib/types.ts`)
Every addition is optional, so the current `daewoo.json` stays valid; the loader fills defaults.

| Type | Addition |
|---|---|
| `SourceRecord` | `publisher?: string` (as printed; default Seoul Economic Daily, or Yonhap when `wire: "yonhap"`), `sourceClass?: 'sed' \| 'outlet' \| 'official'`, `officialBody?: 'kftc' \| 'dart' \| 'court' \| 'gazette'`, `via?` gains `'daum-news'`, `research?: string[]` |
| `Citation` | `summary?: Localized`, our text for another outlet's article (`wireSummary` is read as `summary`) |
| `TimelineEvent`, `Transition` | `dateKind?: DateKind`, `research?: string[]` |
| `CrossCheck`, `ArchiveGap` | `research?: string[]` |
| `SourceArticle` (resolved) | `publisher` and `sourceClass`, always set |

Effect on existing data: the three Yonhap stories carried on sedaily.com (`sed-10162736`,
`sed-10444915`, `sed-10472690`) become `outlet` citations written by Yonhap. When spec 02's
validator applies rule 1, events whose only source is one of them fail `SOURCE_CLASS` until a
person confirms Yonhap's listing. This spec changes no data.

## Write mode
Preconditions, fail closed: research dir found; verdicts found (D1); outlet registry present
when an `outlet` citation is planned; no `outlet` citation carries an excerpt
(`OUTLET_EXCERPT_PUBLIC`, 7.7); every planned fact confirmed in the mapping table;
`daewoo.json` passes the validator before the run; the generated ledger block is unchanged.
1. Build the new group object in memory. Add events, transitions, sources, citations,
   cross-checks and gap hints; never edit a record without `research` provenance.
2. Run spec 02's validator on the result. Any issue: write nothing.
3. Ledger: replace only the block between `<!-- research-ingest:begin sha256=<hash> -->` and
   `<!-- research-ingest:end -->`. The hash covers the block body, so a hand edit stops the run.
4. Write each file to a temporary name and rename it. Append one line to `docs/DEVLOG.md`.

## Load report (`data/verification/research-load-report.json`)
Sorted keys and arrays, no timestamps:
`{ inputs: [{ file, sha256 }], counts, rejected: [{ id, file, line, codes }], normalized,
gate: [{ id, a, b, c, reasons }], buckets: { ga, na: [{ id, waitingFor }], daReopen:
[{ id, sources: [{ id, reason }] }], daSearch }, facts, crossChecks, gapHints, unmatched,
conflicts, demoRecheck }`. Only IDs, codes, counts, outlet names, URLs and dates.

## Worklists (outside the repository)
`--worklist-dir <dir>` writes `빅카인즈_언론사확인.md` and `빅카인즈_검색목록.md` in the format of
the 2026-11-23 versions. It refuses a directory inside the repository and never overwrites a
file. It replaces the one-off helper kept in the research folder's `_internal/tools/`.

## Public-file guard (`scripts/check-public-files.mjs`)
Reads `git ls-files` (tracked) and `git ls-files --others --exclude-standard` (not ignored),
matches the patterns of requirement 10.1 (the same list as the hook matchers), prints each
offender and exits 1. Node built-ins only; it never edits `.gitignore`.

## Hooks and their targets (requirement 11)
| Hook entry | Calls | Target today | Built by |
|---|---|---|---|
| validate-lineage-json (PostFileSave) | `npm run validate:data` | missing | spec 02 task 3.2 |
| check-i18n-parity (PostFileSave) | `npm run check:i18n` | missing | spec 02 task 8.1 |
| guard-kiro-gitignore (PreToolUse) | `scripts/hooks/guard-gitignore.mjs` | missing | this spec (no other task has it) |
| guard-kiro-gitignore (PostFileSave) | `npm run check:gitignore` | missing | this spec (no other task has it) |
| validate-research-ingest (PostFileSave) | `npm run validate:research` | missing | this spec |
| public-file-guard (PostFileCreate, PostFileSave) | `npm run check:public` | missing | this spec |
| MCP server `lineage-archive` | `scripts/mcp/lineage-mcp.ts` | missing | spec 05 (starts after these tasks are approved); removed from `mcp.json` before submission if not built by 2026-11-30 |

A last task opens Kiro at `atlas-lineage/`, fires each entry once and logs the outcome in
`docs/DEVLOG.md` before the Devpost text names it.

## Correctness properties
- **P1 references resolve** (12.1): every reference in the mapped output resolves.
- **P2 facts are grounded** (12.2): every written fact has a verified, accepted source with a
  passing record.
- **P3 normalization** (12.3): URL fields only, idempotent, no U+2236 or U+00B7 left.
- **P4 monotonicity** (12.4): removing evidence never adds a loaded row or a fact.
- **P5 domain invariance** (12.5): the class follows the writing outlet, not the URL.
- **P6 limit boundaries** (12.6): 200 / 201 and 300 / 301 at input; 200 / 201 code points and
  30 / 31 words in the archive for Seoul Economic Daily and official excerpts; any excerpt on
  another outlet's citation is rejected.
- **P7 check mode is pure and deterministic** (12.7).

## Testing
- fast-check arbitraries (`tests/arbitraries/ingest.ts`) generate exchange rows, opening checks,
  registries and verdicts; small hand-written fixtures in `tests/fixtures/ingest/` use made-up
  companies and no real excerpts. Real research files never enter the repository.
- Property tests live in `tests/properties/ingest.*.test.ts`. `npm test` stays offline.
- An optional smoke test runs check mode on the real research folder when
  `ATLAS_RESEARCH_DIR` is set. It asserts invariants (buckets add up, no file changes), not
  counts, because the research is still being reinforced.

## Copy to change in other specs
- `app/layout.tsx` description and the ModernAtlas eyebrow say facts come from Seoul Economic
  Daily. They stay true until another outlet's article is loaded, then must say "verified
  sources".
- The `lib/types.ts` comment "One Seoul Economic Daily article" changes with the type update.

## Decisions in this design (approved 2026-11-23)
1. Outlet registry `data/verification/publishers.json`: outlet names, listing and official-source
   acceptance only, built from the person-filled table.
2. Mapping table `data/ingest/daewoo-map.json`: a fact needs `confirmedAt` from a person.
3. Review verdict format above, used by ATLAS Lineage and Bill X-Ray (`row_id` plus three
   verdict codes).
4. A person's re-checks in `data/verification/human-checks.json`, without names.
5. Yonhap stories carried on sedaily.com count as Yonhap articles. No data changes; the
   validator flags them until Yonhap's listing is confirmed.
6. KRX KIND filings and other government agencies' legally required records are accepted
   per row in the confirmation table; company-site copies and press releases are not. On
   2026-11-23: 9 KRX KIND filings `인정`, 9 other official sources `불인정`. No accepted
   filing has a verified excerpt yet, so the preview's 가 count is unchanged.
7. Other outlets' citations are written without an excerpt (amended 2026-11-23 08:55,
   re-approved 2026-11-23; replaces the `rights.outletExcerpts` gate): our sentence from the
   mapping table plus the research source row id as the link to the private excerpt (7.7).
