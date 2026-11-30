---
inclusion: fileMatch
fileMatchPattern: ['data/global/**', 'tools/collect-sec.ts', 'lib/archive/global.ts']
---

# US comparison corpus: source rules

The US cohort exists so judges outside Korea can compare Daewoo's breakup with American
restructurings. It is held to the same standard as the Daewoo archive: primary records only,
nothing filled in by guess.

## Scope (approved 2026-11-23)
- No Chapter 11 on record: Apple (AAPL, CIK 0000320193), Microsoft (MSFT, 0000789019), Amazon (AMZN, 0001018724),
  Berkshire Hathaway (BRK-B, 0001067983), Walmart (WMT, 0000104169).
- Chapter 11 filed: Enron (Chapter 11, 2001), WorldCom (2002), Lehman Brothers (2008),
  Blockbuster (2010), Eastman Kodak (2012).
- Adding or removing a company needs a human decision.

## What counts as a source
- SEC EDGAR filings only (10-K, 10-K405, 8-K, and the acquirer's 8-K when the company merged away).
- SEC EDGAR filings are **official records** under `journalism-grounding.md` rule 1 (a disclosure
  a government agency publishes as required by law). A person accepted the SEC as an official
  source on 2026-11-25 (the team lead), as that rule requires for sources other than the KFTC,
  DART, the courts and the Official Gazette. So the official-record excerpt limits apply: at most
  200 characters **and** at most 30 English words (`npm run validate:data` rule
  `quote-over-30-words`).
- The 1998 baseline is the FY1998 annual report. Walmart's fiscal year ends on 31 January, so its
  1998 report is the one for the year ended 1999-01-31. Blockbuster had no 1998 report of its own;
  its baseline is the parent Viacom's FY1998 10-K405, and Viacom ownership counts as one owner change.
- A Chapter 11 date comes from the 8-K that reports the petition, not from news or encyclopedias.

## How to collect (`tools/collect-sec.ts`)
- Declared User-Agent from the environment variable `SEC_USER_AGENT` (`ATLAS-Lineage <contact e-mail>`,
  kept in `.env.local`, never committed); at most one request per second.
- Full filings stay in `.cache/sec/` (ignored by git). Never commit filing text.
- Quotes are verbatim, at most 200 characters, and must be found in the filing text by
  `npx tsx tools/collect-sec.ts seal`, which also fills the quote hash, the page hash and the
  retrieval date. A quote that is not found stays `verified: false`.
- A `counterparty` name, and a `subject` (the name of the business that moved), must appear in
  the cited filing; `seal` checks both.

## Company facts: headcount and revenue (added 2026-11-23/25)
- `profile.employees` and `profile.revenue` hold the FY1998 figure and the latest one; for a company
  that went through Chapter 11, the last annual report before the petition (`kind: last_annual`).
- As filed, inside one quote: the number, its unit (thousand / million / billion, or the full
  figure), the filing's own term (net sales, revenues, operating revenues ...) and the year of
  `as_of`. "approximately" in the quote sets `approx: true`. No rounding, no unit conversion, no
  merging of terms, no totals made up from two figures (WorldCom's two groups are joined by `+`).
- When the filing gives a figure only in a table whose unit header is too far away to fit one
  quote (200 characters, 30 words), the value is `미확인` and the reason goes into `profile.gaps`
  with `field: employees | revenue`. Never take the number from memory or another site.
- The sources of these figures count toward "근거 사료 N건", which equals the inspector's source list.

## Classification (shared with the Daewoo side)
- `fate` is what happened to the 1998 legal entity: alive, merged, sold, liquidated or unknown.
  Where the business went is recorded as a separate `layer: business` event.
- `layer: entity` = the company itself changed (shares, merger, name, Chapter 11, plan, liquidation).
  `layer: business` = a business or its assets moved between companies: an asset sale or split
  (out), or this company's acquisition of another business (`type: acquisition`, in). The graph
  draws acquisitions into the company. GO US counts "business out" and "acquired" separately;
  the Daewoo archive does not collect its affiliates' acquisitions, so Korea shows "not collected".
- `owner_change: true` only when the quoted filing states that control moved.
- Anything not established by a filing goes into `gaps[]` in plain words.
