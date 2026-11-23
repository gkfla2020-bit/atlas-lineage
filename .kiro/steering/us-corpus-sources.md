---
inclusion: fileMatch
fileMatchPattern: ['data/global/**', 'tools/collect-sec.ts', 'lib/archive/global.ts']
---

# US comparison corpus: source rules

The US cohort exists so judges outside Korea can compare Daewoo's breakup with American
restructurings. It is held to the same standard as the Daewoo archive: primary records only,
nothing filled in by guess.

## Scope (approved 2026-11-23)
- Thrived: Apple (AAPL, CIK 0000320193), Microsoft (MSFT, 0000789019), Amazon (AMZN, 0001018724),
  Berkshire Hathaway (BRK-B, 0001067983), Walmart (WMT, 0000104169).
- Failed / dissolved: Enron (Chapter 11, 2001), WorldCom (2002), Lehman Brothers (2008),
  Blockbuster (2010), Eastman Kodak (2012).
- Adding or removing a company needs a human decision.

## What counts as a source
- SEC EDGAR filings only (10-K, 10-K405, 8-K, and the acquirer's 8-K when the company merged away).
- The 1998 baseline is the FY1998 annual report. Walmart's fiscal year ends on 31 January, so its
  1998 report is the one for the year ended 1999-01-31. Blockbuster had no 1998 report of its own;
  its baseline is the parent Viacom's FY1998 10-K405, and Viacom ownership counts as one owner change.
- A Chapter 11 date comes from the 8-K that reports the petition, not from news or encyclopedias.

## How to collect (`tools/collect-sec.ts`)
- Declared User-Agent `ATLAS-Lineage gkfla2020@gmail.com`; at most one request per second.
- Full filings stay in `.cache/sec/` (ignored by git). Never commit filing text.
- Quotes are verbatim, at most 200 characters, and must be found in the filing text by
  `npx tsx tools/collect-sec.ts seal`, which also fills the quote hash, the page hash and the
  retrieval date. A quote that is not found stays `verified: false`.
- A `counterparty` name must appear in the cited filing.

## Classification (shared with the Daewoo side)
- `fate` is what happened to the 1998 legal entity: alive, merged, sold, liquidated or unknown.
  Where the business went is recorded as a separate `layer: business` event.
- `layer: entity` = the company itself changed (shares, merger, name, Chapter 11, plan, liquidation).
  `layer: business` = a business or its assets moved to another company (asset sale, split).
- `owner_change: true` only when the quoted filing states that control moved.
- Anything not established by a filing goes into `gaps[]` in plain words.
