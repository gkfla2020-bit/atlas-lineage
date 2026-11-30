# data/

- `groups/`: one JSON file per business group (the archive). Version 1 has `daewoo.json`.
- `notes/`: the source ledger (every article ID, corrections, open items).
- `schema/`: `event-types.json`, the draft mapping from event types to nine top-level axes
  (team review of 2026-11-24, reply of 문영광 of 2026-11-25), each in one of six display groups.
  `validate:data` fails on a type that is not in it. Not used on screen until a person confirms
  the axes.
- `verification/`: outputs of the verification scripts.

## Rights

Article titles in this folder, and the excerpts of Seoul Economic Daily articles and
official records, belong to their publishers. The MIT License in [/LICENSE](../LICENSE)
covers the code of this repository and does not apply to them. Each quotation is shown with
its publisher, date and a link to the original article. An article by any other outlet
(a Yonhap story carried on sedaily.com included) appears without an excerpt: publisher,
date, title, link and our own sentence. Its verbatim excerpt is kept outside this
repository (decision of 2026-11-23).
