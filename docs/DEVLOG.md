# Development log: what the specs, steering and hooks caught

This log feeds the Devpost write-up ("how spec-driven development reduced errors compared
with vibe coding"). Each entry names the rule that caught the problem and what would have
shipped without it.

## 2026-11-20

### 1. Search results pointed to dead articles
- **What happened:** two en.sedaily.com URLs returned by a web search (a GM Korea article
  dated 2026-01-01 and a Doosan article dated 2025-12-17) answered HTTP 404 when fetched.
- **Caught by:** `journalism-grounding.md` rule 2 ("never cite a URL that has not been
  fetched") and the planned `verify:sources` gate.
- **Without it:** the Doosan article was the only source found for "Doosan Infracore (now HD
  Hyundai Infracore)". A vibe-coded data file would have shipped a broken citation.

### 2. The archive search page asks for a human
- **What happened:** www.sedaily.com search shows an anti-automation confirmation page.
- **Decision:** not bypassed. Contemporary 1999–2005 clippings are recorded as
  `contemporary-source` gaps with Korean search hints for a person to run.

### 3. "Founder" is not what the sources say
- **What happened:** the directive's sample data sets `founder: Kim Woo-choong`. Every
  verified article calls him "the late Daewoo Group Chairman" or "former Chairman".
- **Caught by:** grounding rule 4 (person roles follow the source).
- **Result:** `founder` stays empty (gap); `chairman` is recorded with evidence.

### 4. The obvious successor that no source states
- **What happened:** Daewoo Motor → GM Korea is common knowledge, and ATLAS has a `gm-korea`
  group page, but no Seoul Economic Daily article fetched today states the link.
- **Caught by:** grounding rule 3 ("never infer a successor from general knowledge").
- **Result:** Daewoo Motor's successor is a gap; the graph shows no edge; the archivist says
  the successor is not verified yet.

### 5. Excerpt limit
- **What happened:** the best sentence in the KDB article is 31 words.
- **Caught by:** the 30-word excerpt rule (validator code `EXCERPT_LENGTH`).
- **Result:** a verbatim 29-word substring is stored instead.

### 6. One article, three addresses
- **What happened:** the FTC/Hanwha Ocean article is served under `/politics/`, `/culture/`,
  `/news/` and `/finance/` paths.
- **Result:** the archive stores the fetched URL; the verifier records the canonical link.

### 7. Slider range
- **What happened:** the directive's 1998–2024 range would hide the verified August 2026
  standalone-forfeiture law.
- **Result:** the range is 1998–2026 (spec 02, decision "year range").

## License text provenance
`LICENSE` body copied from the SPDX License List data repository
(`https://raw.githubusercontent.com/spdx/license-list-data/main/text/MIT.txt`, fetched
2026-11-20, 1,078 bytes, SHA-256 `b05785f9f18e6716bab63424b11454513b9943a222595b70411009202fc592b5`).
Only the copyright line was edited: `Copyright (c) 2026 Seoul Economic Daily` (set on
2026-11-20 on the product owner's side). The LICENSE copyright holder must be confirmed by
the user one final time before the public repository is created.
