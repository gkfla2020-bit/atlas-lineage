# Mockup (2026-11-20)

Clickable mockup for the product owner's go/no-go decision. Not the full build.

Run: `npm run dev`, then open http://127.0.0.1:3998 (loopback only).

## What is real (from data/groups/daewoo.json, committed in 421275c)
- 18 company records, 62 events, 56 sources, 21 gaps; titles, input dates, reporters, excerpts and URLs.
- Graph state per year is computed from verified transitions only (`lib/mock/lineage-state.ts`).
- Archivist answers are the archive's own event summaries, each cited to that event's source.
- ATLAS links use `successor.atlasUrl` (pattern from data/verification/atlas-groups.json).

## What is mockup-only
- Archivist: 5 prepared topics matched by keywords (`lib/mock/archivist.ts`); no LLM, no Bedrock.
- Corrected sources: when an answer cites an article with an editor's note, the sentence is
  marked `[n*]`, the note is shown, and the date basis lists the event's cross-check records
  (labelled as not Seoul Economic Daily sources). Today this applies to the 2001-08-23 DSME exit
  only (FSS 2001-09-05, Yonhap 2009-01-21).
- Below 720px the graph is replaced by a vertical tree with the same per-year state.
- One hand-entered gap span: Ssangyong Motor 2005-2021 shown as "being verified" (gap-trans-ssangyong-2004-2022).
- Display rule: an owner without a successor record is shown only in the year reported; later years show "last verified".
- SSH/telnet: banner text only; no server. Graph layout coordinates are hand-set.
- No tests yet; `npm run verify:sources` still not written.

Screens: `docs/mockup/screens/` (headless Edge; 01-10 at 1440x900, 11-14 at 360px).
