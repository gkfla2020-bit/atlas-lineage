<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project rules for coding agents

Static Next.js app (S3 + CloudFront) with shared domain logic in `lib/`. A serverless backend is planned; it is not written yet.

### Commands
| Task | Command |
|---|---|
| Dev server (port 3998; runs `next dev frontend`) | `npm run dev` |
| Fast check | `npm run verify:fast` (typecheck + tests) |
| Full check before a PR | `npm run verify` |
| Static build (output `site/`) | `npm run build:static` |
| Update the live site | `YES=1 npm run deploy:front` (see `docs/DEPLOY.md`) |

### Folders
| Folder | Holds | Rule |
|---|---|---|
| `frontend/` | the web app: `app/` (Next entry points, thin), `components/` (screens), config | imports from `lib/`; `lib/` never imports from `frontend/` or `backend/` |
| `backend/` | code that runs on a server: `api/` (serverless Ask function), `bbs/` (SSH and telnet) | handlers stay thin and call `lib/`; the only place that may import the AWS SDK |
| `lib/` | shared pure domain logic (graph, archive, terminal, archivist, text) | no DOM, no secrets, no network keys; used by frontend, backend and tests |
| `scripts/` | checks and deploy (`scripts/deploy/`) | one job per script |
| `data/` public, `private/` never committed | | nothing from `private/` may reach `site/` (`npm run check:private`) |

### Conventions
- Commits: `<type>(<scope>): <description>` (feat, fix, docs, refactor, test, chore). One change, one purpose.
- Public repository text (README, PRs, docs) in English, problem first; internal notes may be Korean.
- Screen copy: no claim without a cited source; empty records stay blank (see `.kiro/steering/design-copy-rules.md`).
- Do not print or commit `.env`, `.deploy-aws.json`, keys.
- Report what was not verified as "unverified".
