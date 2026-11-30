# Research record: grounded answers, hallucination harms, social context

Retrieved 2026-11-29 from public pages (paraphrased, not copied). Used for the archivist plan
(`docs/design/archivist/README.md`) and the theme-fit argument. External context is **not** archive data.

## What was checked

| Topic | Source | What it says (short) |
|---|---|---|
| Retrieval-augmented generation | https://en.wikipedia.org/wiki/Retrieval-augmented_generation | Grounding answers in retrieved documents lets a model use current or domain data. It does **not** remove hallucination: the model can still invent around the source text. Failure modes listed: retrieval misses key facts, statements taken out of context or misattributed, conflicting or outdated sources, overconfidence when information is missing, poisoned sources. Citations let users verify, but the page does not say citations are reliable |
| Hallucination | https://en.wikipedia.org/wiki/Hallucination_(artificial_intelligence) | Training rewards guessing, so models answer even without knowledge. Documented harms: fake case law in court filings (Mata v. Avianca, 2023; over 1,300 listed instances a year after a 2025 database launch), a chatbot's invented fare policy that an airline had to honour (Moffatt v. Air Canada, 2024), fake citations in a consulting report (Deloitte, Australia), 69 of 178 DOIs from GPT-3 wrong or non-existent (2023 study). Mitigations named: grounding, abstention (reward saying "I don't know"), hard-coded responses and guardrails, citation checking, human review. The page states mitigation cannot guarantee accuracy |
| Digital preservation | https://en.wikipedia.org/wiki/Digital_preservation | Services, formats and software become obsolete; emulation (recreating the original environment) and migration are the main strategies; migration can affect authenticity. The page gives no examples of lost online services |
| Korean PC communication | https://ko.wikipedia.org/wiki/PC통신 (see the earlier record) | Chollian VT service ended 2007-12-27, Hitel VT 2007-02-28, Nownuri 2013-01-31, Unitel 2022-06-30. Decline began in 1999 with broadband |
| Daewoo background (external context) | https://en.wikipedia.org/wiki/Daewoo | About US$50 billion of debt at the 1999 collapse; the page calls the group third-largest in 1997 and second-largest in 1999 without reconciling the two, and cites 275 subsidiaries where the Seoul Economic Daily archive records 41 affiliates and 396 overseas subsidiaries. Founder Kim Woo-choong returned and was arrested in 2005 and sentenced to 10 years in 2006 |

## Not found or not verified
- A Nieman Lab article on the Washington Post archive chatbot returned 404 (guessed URL). **No verified description** of how a newsroom archive chatbot is designed was obtained; do not cite one.
- How reliably models cite sources correctly (the RAG page does not say).
- Whether the Daewoo rank and subsidiary figures on Wikipedia are wrong: they differ from the archive, which is built on Seoul Economic Daily articles; this record does not judge which is right.
- Any measured social benefit of this project. All benefit statements in the plan are hypotheses.

## What the research changes in the plan
1. Retrieval-style answers still fail in known ways, so the archivist must not generate free text: it composes sentences from verified event summaries, each with its source, and refuses otherwise.
2. Abstention is the documented fix that models struggle with, so refusal is a first-class, tested behaviour with its own test set.
3. Public figures about the same company disagree across general sources (rank, subsidiaries); a source-cited chronology is a real gap, not a decoration.
4. Emulation is a recognised preservation strategy: the terminal is an emulated service interface that carries today's data.
