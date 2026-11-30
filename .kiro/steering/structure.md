---
inclusion: always
---

# Project structure

```
.kiro/                     specs, steering, hooks, MCP settings (must be committed)
frontend/                  the web app (`next dev frontend`, `next build frontend`)
  app/                     Next.js routes: page, layout
  components/              React UI
    modern/                lineage graph, year slider, affiliate cards, timeline
    terminal/              xterm.js host + CRT overlay
    microfilm/             source viewer modal
    archivist/             question box and cited answers
backend/                   code that runs on a server
  api/                     /api/ask as a serverless function (Lambda)
  bbs/                     SSH and telnet adapters around lib/terminal/session.ts
lib/
  types.ts                 shared data types (the schema in TypeScript)
  data/                    archive registry and loaders
  lineage/                 validation, graph, year snapshots, ASCII tree
  terminal/                parser, commands, ANSI renderer, line-editing session
  archivist/               retrieval, grounded compiler, citation guard, LLM adapter, cache
  i18n/                    locale config and message catalogues
  text/                    display width and wrapping helpers (Hangul = 2 columns)
data/
  groups/<groupId>.json    one file per business group
  schema/                  JSON Schema for group files
  verification/            output of `npm run verify:sources`
  cache/                   pre-computed archivist answers
scripts/                   validators, verifiers, MCP server, hook helpers
tests/                     Vitest suites; property-based tests live in tests/properties/
docs/                      decision log and Kiro usage notes for the Devpost write-up
```

## Conventions
- File names: kebab-case. React components: PascalCase files in `frontend/components/`.
- IDs in data: kebab-case, stable forever (`daewoo-shipbuilding`, `evt-2023-hanwha-ocean`).
- No default exports in `lib/`.
- A new business group = one new file in `data/groups/` plus one line in
  `lib/data/registry.ts`. No other code change should be needed.
