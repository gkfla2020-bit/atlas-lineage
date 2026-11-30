---
inclusion: fileMatch
fileMatchPattern: ["frontend/components/**/*", "frontend/app/**/*", "docs/design/**/*", "README.md"]
---

# Design and copy rules

Screens and design notes are where invented claims slip in. These rules apply on top of
`journalism-grounding.md`.

1. Every statement shown to a visitor is either an archive record (an event, a source, a
   count) or product metadata. Do not add numbers, rankings or superlatives that no record backs.
2. Outcomes are named by event and year, taken from the archive's own event: for example
   `Enron · Chapter 11, 2001` comes from event `us-enron-2001-ch11`. Do not collapse outcomes
   into a survived/dead binary.
3. SEC documents name the form and the filing date separately from the fiscal period. A filing
   date is not the event date.
4. Do not compare the product or the publisher with other outlets, and do not add claims about
   the organization (founding year, awards, partnerships) that the README or product steering
   does not already state.
5. en.sedaily.com is read-only. Never describe it as a live integration or as written to by this app.
6. Excerpts stay verbatim and at most 200 characters; the screen shows the character count.
7. Design captures under `docs/design/` are produced with `npm run shot`, never edited by hand.
