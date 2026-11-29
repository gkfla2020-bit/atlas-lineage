# Reference record: what the existing ATLAS service is

Read 2026-11-29 from the team's own repository and the review site. This is **context about an existing service**, not archive data. Lineage is built as an independent work (decision of 2026-11-29); anything reused from ATLAS must be listed in the README's "existing service" section.

## What was read
| Source | What it says (short) |
|---|---|
| `dev/atlas/PRODUCT.md` (local, team repo) | Korean Company Atlas: shows how Korean policy, law and ownership reach listed companies, in English, for people outside Korea. Positioning: "connections are recorded with source and date". Principles: every connection has a source and date; English by default; experts and beginners share one screen; progressive enhancement; "a record, not advice". Evidence on hand: 102 business groups, 121,954 articles, 53 nodes and 84 edges, 345 company files |
| `dev/atlas/DESIGN.md` (local) | Design north star "The Stamped Ledger": white paper, rules instead of boxes, flat at rest, one interaction color (Seal Garnet) separate from four data colors, selection shown by ink inversion, tabular numbers. Prohibitions: colored card side stripes, green/red profit coding, purple-blue gradients and glassmorphism, shadows at rest, colors without a meaning |
| `https://dev.atlas.sedaily.ai/` | Reachable, no login. Sections: business groups, controlling persons, laws, regulators, policies, market access, news power, sources. Languages: Korean, English, Chinese, Japanese. States that co-movement is not causation and the content is not trading advice |
| `https://dev.atlas.sedaily.ai/groups/` | A 2026-05-01 snapshot ranking of 102 groups with sources and dates in the header. No 1998-to-2026 history on that page |
| `https://atlas.sedaily.ai` | Does not resolve (DNS). The production address in the docs is `en.sedaily.com/atlas/`; the review address is `dev.atlas.sedaily.ai` |

## Not verified
- Whether `en.sedaily.com/atlas/` serves the same build as the review site (not fetched).
- Which ATLAS assets (code, data, brand) this repository reuses; that needs a human check for the README split (new code / existing service / data used).

## What it changes in Lineage's design (our inferences)
1. The shared essence is "source and date on every connection". Lineage adds time (1998 to 2026) to the same idea.
2. Selection is shown by ink inversion and the interaction color stays separate from data colors; the arrival screen applies this (white selected segment, cyan only for "alive").
3. Do not use decoration colors without meaning; keep the glow only for the "signal alive" motif.
4. Add the "a record, not advice" line (done on the arrival screen).
