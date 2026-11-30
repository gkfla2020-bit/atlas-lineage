---
inclusion: always
---

# Technology stack

| Layer | Choice | Why |
|---|---|---|
| Web app | Next.js (App Router) + TypeScript (strict) | One project; the pages are exported static, so `/api/ask` is a separate Lambda (`backend/api/`) |
| Styling | Tailwind CSS v4 + CSS variables | ATLAS-like tokens, dark mode, terminal palettes |
| Modern graph | React Flow (`@xyflow/react`) | Accessible, keyboard-focusable nodes, pan/zoom |
| Web terminal | xterm.js (`@xterm/xterm`) | A real VT100/ANSI emulator, so the browser renders the same bytes an SSH client does |
| SSH server | `ssh2` (pure JavaScript) | Guest login with any OpenSSH client; no native build |
| Telnet server | Node `net` + a small RFC 854/857/858/1073 negotiator | No dependency; authentic 1990s access path |
| TS scripts | `tsx` | Runs the BBS server, validators and the MCP server from TypeScript sources |
| Tests | Vitest + fast-check (property-based) | `npm test` runs everything offline in one line |
| E2E (optional) | Playwright against the installed Edge/Chrome | Demo path smoke test |
| AI (optional) | Amazon Bedrock Converse API behind a citation guard, called only from the Lambda in `backend/api/` | Off by default; the grounded compiler is the default archivist and the browser fallback |
| Backend hosting | One AWS Lambda (Function URL) behind CloudFront `/api/*` | Serverless, one domain, no API Gateway; the hackathon needs speed over structure |

## Rules
- The command engine (`lib/terminal/`), lineage engine (`lib/lineage/`) and archivist
  (`lib/archivist/`) are isomorphic TypeScript with no DOM or Node imports, so the web app,
  the BBS server, the MCP server and the tests all run the same code.
- `lib/archivist/` stays isomorphic: it defines the `ArchivistLLM` interface and the guard, never imports the AWS SDK. The Bedrock adapter lives in `backend/api/` so no credential path reaches the browser bundle.
- Model input is public records only (`data/groups/*.json`); nothing from `private/`.
- Data is static JSON in `data/groups/`. No database. At this size (one group, dozens of
  records) a graph database would add cost without changing any answer.
- Bind every local server to `127.0.0.1` explicitly.
- Never commit secrets or generated host keys (`.bbs/` is ignored).
- Do not add a dependency for something a 30-line function does.

## Commands
- `npm run dev` — web app on http://127.0.0.1:3998
- `npm run bbs` — SSH on 127.0.0.1:1998 (`ssh -p 1998 guest@127.0.0.1`), telnet on 127.0.0.1:2323
- `npm test` — unit + property-based tests (offline)
- `npm run validate:data` · `npm run check:i18n` · `npm run check:gitignore` — hook targets
- `verify:sources` — planned network check of every cited URL (writes `data/verification/sources.json`); the script is not written yet, so there is no npm command
- `npm run build` — production build
