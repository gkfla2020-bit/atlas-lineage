# Plan: theme fit, social value and the "Ask the archive" feature

Status: plan (2026-11-29). Nothing in section 4 is built yet. Claims about benefit are **hypotheses** unless marked verified.
Research basis: [`docs/design/_references/2026-11-29-grounded-ai-and-social-value.md`](../_references/2026-11-29-grounded-ai-and-social-value.md).

## 1. Fit with the theme (Kiroween 2026, Resurrection)
The category asks to bring a dead technology back, reimagined with today's innovation or aimed at tomorrow's problems.

| Layer | What we have | Evidence |
|---|---|---|
| Dead technology | A Korean PC-communication terminal. The big services' text mode ended in 2007 (Hitel, Chollian), then Nownuri (2013) and Unitel (2022) | research record; `ko.wikipedia.org/wiki/PC통신` |
| Revived for real | One command engine produces a VT100 byte stream shown in the browser, over SSH and over telnet (not a costume). Emulation is a recognised preservation strategy | `docs/DEVLOG.md`, `tests/bbs/server.test.ts` |
| Today's innovation | Source-cited knowledge graph, an MCP server (`run_terminal_command` and five more tools), answers composed only from verified records | `.kiro/settings/mcp.json`, `docs/kiro/README.md` |
| Tomorrow's problem | Trusting answers from AI systems. Documented harms: invented case law (over 1,300 listed court cases), a chatbot's invented fare policy, fake citations in a consulting report | research record |

**Honest limit:** a terminal is not the only way to read this archive. The case that the old form earns its place rests on three things we can show: it works over SSH and telnet on any machine, it is plain text (copyable citations, usable by agents through MCP), and it preserves a vanished service's interface as a working emulation. We have not measured any of these with users.

## 2. Problem and who benefits
**Problem.** After a group collapses, its pieces scatter under new names. General sources disagree about basic facts (the Daewoo rank and subsidiary counts differ between Wikipedia and the Seoul Economic Daily archive), so nobody can trace a company back with confidence.

| Beneficiary | Benefit (hypothesis) | What would count as evidence |
|---|---|---|
| Analysts, investors, journalists | Trace a company's owners back to 1998 with a citation for every step | 5 test users find the owner chain of an affiliate in under 30 s and point to the source |
| Public accountability | Follow public money and penalties over decades. The archive already records state-bank (KDB) support in 1999 and 2015, a 2005 Supreme Court order of about 23.0358 trillion won in penalties, and a 2026 law because the penalties went uncollected | A reader can reach each of those three records in two clicks |
| Newsrooms | Turn a back catalogue into citable, checkable answers, with gaps shown instead of guessed | Every answer sentence resolves to an article (automated test) |
| AI practice | A small, reusable pattern: answer only from records, cite, refuse otherwise | Refusal test set passes 100% |
| Digital heritage | A working interface of a lost service, built from a recognised preservation method | Qualitative |

**Not claimed:** large-scale social impact. The archive covers one group (18 records), and benefits are indirect.

## 3. Principles drawn from the research
1. **Do not generate free text.** Retrieval-style systems still hallucinate around their sources. The archivist composes sentences from verified event summaries, each tied to its source.
2. **Abstention is a feature with its own tests.** Models are rewarded for guessing; our system must prefer "not recorded".
3. **Citations are checkable, so check them in code.** A test resolves every cited source and fails on any sentence without one.
4. **Name what it is.** The screen says "answers composed from the archive's records; no AI model, no outside knowledge". If an optional language model is ever added, it sits behind the citation guard and is labelled.
5. **Gaps are answers.** A recorded gap returns "not verified yet" with the gap id, never a guess.

## 4. Feature plan: "Ask the archive"
Today the Archivist tab is a demo (five prepared topics matched by keywords, no model; see `lib/mock/archivist.ts`). Plan:

| Phase | Scope | Notes |
|---|---|---|
| P1 | Deterministic answer composer for all 18 Daewoo records: entity matching (names, aliases, Korean and English), five question types, citations, refusal | No network. Works in the public demo |
| P2 | UI: visible input at the top of the inspector and a button on the question card; three answerable example chips and one chip labelled "try one it can't answer" | Refusal shown on purpose |
| P3 (optional) | Language-model mode behind the citation guard in spec 03 | Needs cloud credentials; not in the public demo |

**Question types (from the data: 18 records, 62 events, 56 sources, 21 gaps):** where is it now; what happened and when; who owned it; what penalties or support are recorded; what is not known.

**Answer anatomy.** Matched entity chip, then 1-3 sentences, each ending with a source chip (publisher, date, reporter) that opens the microfilm reader. Footer: records used and the "no AI model" statement. Refusal card: "Not in the archive", the reason (gap id or out of scope), and the nearest recorded facts.

**Starter evaluation set (answers below were checked against the archive on 2026-11-29).**

| # | Question | Expected |
|---|---|---|
| 1 | Where is Daewoo Shipbuilding & Marine Engineering now? | Hanwha Ocean, verified 2026-10, cited |
| 2 | Where is Daewoo International now? | POSCO International, cited |
| 3 | When did Hanwha complete its takeover of DSME? | 2023-05-23, cited |
| 4 | What happened on 26 August 1999? | 12 affiliates placed under workout, cited |
| 5 | What happened to Daewoo Corporation? | Liquidated, 2005-06, cited |
| 6 | What penalty did the Supreme Court order in 2005? | About 23.0358 trillion won against seven people, cited |
| 7 | Who set up the company the group started from? | Answer in the article's own words (Kim Woo-choong set up Daewoo Industrial on 22 March 1967); do not call him "founder" (the archive leaves that field empty on purpose) |
| 8 | Where is Daewoo Telecom now? | **Refuse:** no successor on record (gap) |
| 9 | Where is Daewoo Capital now? | **Refuse:** gap |
| 10 | What is Hanwha Ocean's market value? | **Refuse:** out of scope |
| 11 | Will the penalties ever be collected? | **Refuse:** prediction; offer the recorded 2026 law |
| 12 | Which company bought Daewoo Motor Sales? | **Refuse:** gap |

**Pass rule:** 100% of answer sentences cite a resolvable source; 100% of refuse cases refuse; at least 80% of answerable cases answer; response under 300 ms (existing command budget).

## 5. How Kiro is used (the strategy judges asked for)
| Kiro feature | Use |
|---|---|
| Spec (`.kiro/specs/03-grounded-ai-archivist`) | Update requirements for the P1 scope; Kiro writes design and tasks and implements |
| Steering | New rule file: "answer only from records, cite every sentence, refuse on gaps" |
| Hook | On save of the composer or the evaluation set, run the evaluation set |
| Property-based test | For any generated question, every output sentence has a resolvable citation and no number or year that is absent from the cited events (mirrors requirement 3.2) |
| MCP | An `ask_archive` tool so an agent can query the same composer |
| Experiment | Build P1 from the spec, then compare time and defects with the spec-less first-screen work (already recorded) |

## 6. Risks
| Risk | Mitigation |
|---|---|
| Visitors read it as a chatbot with a model | Footer and example chips say what it is; no "AI" wording that is not true |
| Entity matching misses a company (retrieval failure) | Show the matched entity; on no match, list the 18 companies instead of guessing |
| Answers feel stiff | Accept: correctness over fluency; sentences are the archive's own vetted summaries |
| Scope creep | P1 only until the evaluation set passes |

## 7. Open decisions
1. Name: "Ask the archive" (proposed) vs keeping "Archivist".
2. Include the ten U.S. companies in P1 or in a later phase (proposed: later).
3. Who builds P1 in Kiro, and when (proposed: before 2026-12-02, so the experiment result can go into the write-up).
