# Kiroween 2026 judging scorecard v2 — after argument review

Previous version: `judging-scorecard-v1.md`. Review inputs: `problem-definition-v1.md`,
`judge-defense-v1.md`, `submission-review-v1.md`, `devpost-v3.md`, `video-script-v3.md`.
This is an internal readiness score, not a prediction of the judges' score.

## Eligibility gate

Unchanged from v1. The repository was private when checked on 2026-12-01. Public GitHub visibility,
a public video under three minutes, the live URL, root `.kiro/` and the MIT license must all pass
before point optimization matters.

## Live judge-path check

Checked against `https://al.sedaily.ai/` on 2026-12-01 at 1440 × 900:

- `WHOIS Hanwha Ocean` resolves and prints 1999, 2000, 2001, 2015 and 2023;
- the evidence line includes `SOURCE <id>`;
- the summary includes `1998 entity: sold`;
- direct Explorer state works with company `daewoo-shipbuilding` and transition
  `t-dsme-2023-hanwha`;
- Explorer shows source links and `Read the original in the microfilm reader`.

Important implementation detail: Explorer deep-link state uses the transition ID
`t-dsme-2023-hanwha`, not the public event ID `evt-2023-05-23-hanwha-ocean`.

## Score movement

### Potential Impact — 7/10, up from 6

Why it moved:
- one task-defined reader and trigger;
- one exact task and completion condition;
- objective archive scale, with no market-size claim;
- the current workaround and root cause are separated;
- measured demand and time saved are explicitly outside the claim.

What keeps it below 8:
- no observed outside-user result or adoption evidence;
- current evidence proves utility of the task, not demand for the product.

Directly controllable next move:
- make the film complete the live judge path by 1:14 without an explanatory detour.

### Technological Implementation — 8/10, unchanged

Why it remains strong:
- one source rule has a complete planned chain from steering to product;
- `demo-blocked.ts` was run again: original archive passed, wire excerpt and no-source event were
  blocked;
- specs, validator, property tests and read-only MCP have distinct roles.

What keeps it below 9:
- the causal chain has not yet been captured in one short recording;
- actual IDE hook firing remains unobserved and is correctly excluded.

Directly controllable next move:
- record the four matched shots in `video-script-v3.md` and one MCP result for Hanwha Ocean.

### Design — 9/10, up from 8

Why it moved:
- the core task now uses three roles: Terminal finds, Explorer verifies, microfilm shows the original;
- Watch and Trace are explicitly secondary instead of being defended as equally necessary;
- the live deep link preserves the selected company and event.

What keeps it below 10:
- final phone and edited loading behavior are not yet checked in the submission film.

Directly controllable next move:
- cut connection and loading waits; keep one phone action under nine seconds.

### Innovation / Idea — 9/10, unchanged

Why it remains strong:
- the resurrected object is a transport-independent interaction grammar, not a CRT palette;
- the current lineage problem appears before the retro interface;
- the same state over browser, SSH and telnet is a concrete technical differentiator.

What keeps it below 10:
- real SSH parity still needs a submission-quality capture.

Directly controllable next move:
- place browser and SSH side by side on the same WHOIS line, not only the main menu.

### Presentation — 5/10 submission readiness; 7/10 script readiness

Why the script moved:
- app at 0:00, exact question by 0:08;
- corrected question avoids implying Hanwha Ocean existed in 1998;
- three-screen core path;
- one Kiro rule rather than four unrelated features;
- unsupported claims are listed as exclusions.

Why submission readiness stays at 5:
- no final video exists;
- narration has not been timed against footage;
- SSH capture is missing.

Directly controllable next move:
- record one rough 2:50 cut before any more copy revision.

## Current total

- Submission readiness: **38/50** (7 + 8 + 9 + 9 + 5).
- Document/script readiness: **40/50** if the planned film is counted as a script, not as delivered
  evidence.
- Internal target: **42/50 or higher**, with no criterion below 8 at submission.

Path to 42 without new product features:

1. Kiro causal proof captured: Technological Implementation 8 → 9.
2. Final film delivered and checked: Presentation 5 → at least 8.
3. Total: 42/50.

Potential Impact remains honestly bounded at 7 unless measured usage evidence appears. Do not raise it
by adding unverified demand language.

## Stop rule

Do not create v4 copy or another product feature until a rough v3 film exposes a specific broken
claim or broken path. The next score increase must come from delivered evidence, not more prose.
