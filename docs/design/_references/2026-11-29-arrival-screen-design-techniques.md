# Research record: design techniques for an "arrival" screen and first-use guidance

Retrieved 2026-11-29 from public pages (paraphrased, not copied). Used to decide how the 2026 screen should open for a first-time visitor.
External context is **not** archive data.

## What was checked

| Topic | Source | What it says (short) |
|---|---|---|
| Progressive disclosure | https://www.nngroup.com/articles/progressive-disclosure/ | Show the few core options first, defer the rest to a secondary display. Benefits: learnability, efficiency, fewer errors; items on the first display signal importance. Guidelines: get the split right, make the path to the secondary display obvious with a label that gives strong information scent, choose features from evidence (testing, usage data), keep to two levels |
| Empty and first-use states | https://www.nngroup.com/articles/empty-state-interface-design/ | Three guidelines: communicate system status (a totally empty state causes confusion), give learning cues in context (more memorable than forced tutorials), give a direct pathway to the key task (a message is not enough without a button or link that starts it) |
| Dashboards at a glance | https://www.nngroup.com/articles/dashboards-preattentive/ | Encode quantity with length and 2D position; do not use colour for magnitude (up to 4.5% of people have some colour-vision deficiency); show categories with shape, borders, proximity; avoid pies, donuts, treemaps, radial gauges and 3D; keep a dashboard single-screen and focused so it needs minimal interaction |
| Alluvial diagram | https://en.wikipedia.org/wiki/Alluvial_diagram | A flow diagram for changes in the composition of groups between states or over time; block height is cluster size, stream height is the shared part. The page lists no limitations |
| Sankey diagram | https://en.wikipedia.org/wiki/Sankey_diagram | Emphasizes flow from one state to another; arrow width is proportional to the flow. The page does not discuss readability with many flows |
| Data storytelling | https://en.wikipedia.org/wiki/Data_storytelling | Pairs analysis and visualization with a narrative structure to convince an audience or prompt action. Names one framework (Berinato, HBR). Cites Minard's chart as a display that "can be grasped immediately". Only the first 100,000 of 158,607 characters were read |
| Observe, do not ask | https://www.nngroup.com/articles/first-rule-of-usability-dont-listen-to-users/ | What users say differs from what they do (social pressure, faulty memory, rationalization). Preference and performance correlate only r=0.53. The page gives no sample-size guidance |

## Not found or not verified
- Shneiderman's "overview first, zoom and filter, then details on demand": the Wikipedia page for the author does not state it, and the paper PDF could not be read as text. I know the mantra from memory (the 1996 paper "The eyes have it", which the page lists by title), but **did not verify the wording**; do not quote it.
- A Wikipedia page for scrollytelling returned 404 (guessed URL). No verified description of scrollytelling was obtained; do not cite one.
- No source was found that shows a design for **corporate succession** specifically; the alluvial and Sankey pages are general.
- Whether any technique here improves comprehension for this audience: untested. The 5-person test is the only evidence we can produce.

## What the research changes in the design (our inferences, not the sources' claims)
1. A first-use screen needs a **direct pathway** (a button that starts the key task), not only explanatory text. The 2026 screen currently has none.
2. Put the single most important message on the first display and defer the rest (progressive disclosure). The five state counts are the first display; the graph, evidence, gaps and Ask are secondary.
3. Quantities should use length or position, not colour alone. The state counts are currently colour-only cues in the graph; a count bar or ordered position would carry magnitude.
4. "Where did the pieces go" is a **flow of one body into many states over time**, which is what an alluvial or Sankey layout shows. The signal view already draws 18 lines into four end states; that is the closest existing form. Whether to reuse it as the arrival screen is a design decision, not a research result.
5. The research gives no basis for guessing how visitors behave; test by watching, not asking.
