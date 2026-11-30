# Deploying the working URL (static site on S3 + CloudFront)

The web app needs no server: `npm run build:static` produces a folder of HTML, JS and CSS (`site/`, about 1.3 MB, 28 files). The SSH and telnet terminal (`npm run bbs`) is a separate process and is **not** part of this deployment; judges reach the same engine through the web terminal.

## 1. Build
```
npm ci
npm run build:static
```
- Output: `site/` (git-ignored). The script moves the one server route (`app/api/private-archive`, local development only) aside during the build, then scans `site/` for private-research markers and fails if it finds any.
- Needs Node 20.9 or later. Run `npm run verify` first (typecheck, tests, data checks, private-material check, build).

## 2. Upload
One command does steps 1 to 3 for a fresh account: `bash scripts/deploy/first-setup.sh` (it asks before it creates a new private bucket and a CloudFront distribution under the default *.cloudfront.net name; it changes no DNS and touches nothing that exists; `--destroy` removes what it made). The steps below are what it does, for a team that prefers to do it by hand.

Upload the **contents** of `site/` to the bucket root (not the folder itself). Nothing else is needed; there is no backend, database or secret.

## 3. CloudFront settings
| Setting | Value |
|---|---|
| Default root object | `index.html` |
| HTML (`/`, `index.html`) | Cache about 300 s (matches the ATLAS operating rule), so a fix can go live in minutes |
| `/_next/static/*` | Cache 1 year, immutable (file names carry a content hash) |
| Response headers policy | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN` (the app sets these itself when run as a server; a static host cannot) |
| Unknown paths | A 404 is fine. The production build never asks `/api/private-archive` (that route exists only for a development server with private data) |
| Compression | On (gzip and brotli) |

## 4. Domain and certificate
- Name: `al.sedaily.ai` (Route 53 alias records to the distribution, checked 2026-11-30). The app uses relative paths and needs no base path.
- ACM certificate in `us-east-1` for CloudFront; CNAME or alias from the chosen name to the distribution.

## 5. Judging requirements to keep
- The URL must stay open and free of login until judging ends (Devpost rules; confirm the exact date in the official rules).
- Do not put the SSH host key, `.env` files or the `private/` folder anywhere near the bucket.

## 6. After a deploy, check
| Check | Expect |
|---|---|
| Open `/` in a new window | The question, the two cases and `Trace Daewoo`, then the terminal main menu. A new tab first shows the connect screen (`ATDT 1998`): press a key; `?prologue=0` skips it |
| `?concept=terminal` then the "2026 NOW" tab | The arrival with 18 rows |
| Arrival, "Ask the archive", click the first example | An answer with a source link |
| Browser network tab | No failed request. The static build does not ask `/api/private-archive` (only a development server can have private data) |
| `view-source` or search the bundle for `ATLAS_PRIVATE_DIR` | No match |

## 7. Rollback
Keep the previous `site/` folder (or a bucket version). Re-upload it and invalidate `/index.html` and `/`.

## 8. Deploy from GitHub Actions (every merge to main)
Problem: a deploy needed a person with AWS credentials on a laptop. `.github/workflows/deploy.yml` now does it for every push to `main` (and by hand from the Actions tab, "Deploy" → "Run workflow").

What a run does: typecheck and tests → sign in to AWS with GitHub's OIDC token (no access key is stored anywhere) → copy the full texts that are live from the bucket (`fulltext/`) → build → upload → invalidate `/` and `/index.html` → check that the live site answers. Runs never overlap, and a running upload is never cancelled.

Why the full texts come from the bucket: the upload mirrors `site/` with `--delete`, so a build without `frontend/public/fulltext/` would remove them from the site (#95). The workflow stops before uploading if fewer than 150 are found (188 are live). It never fetches articles from sedaily.com itself. When a source is added to the data, run `npx tsx tools/fetch-fulltext.ts && YES=1 npm run deploy:front` once from a laptop; later runs carry the new text over.

One-time setup (a person with IAM rights; about two minutes):
```
DRY_RUN=1 bash scripts/deploy/ci-setup.sh        # prints the trust and permissions policies, changes nothing
bash scripts/deploy/ci-setup.sh                  # creates the role atlas-lineage-gha-deploy; asks first
gh variable set AWS_DEPLOY_ROLE_ARN --repo gkfla2020-bit/atlas-lineage --body <the ARN the script prints>
```
- The role can be assumed only by `refs/heads/main` of this repository, and can only list and write this bucket and invalidate this distribution. Pull requests and other branches cannot deploy.
- Until the variable is set, a push to main shows a "Deploy skipped" notice and nothing else happens.
- Manual path (laptop) still works: `YES=1 npm run deploy:front`. `scripts/deploy/front.sh` reads the distribution from `DISTRIBUTION_ID` when it is set, otherwise from `.deploy-aws.json`.
- Rollback: revert the commit on `main`; the next run publishes the previous state.
- Not covered: the Ask function (`deploy:back`) and the BBS server are not deployed by this workflow.

## Note
This repository is an independent work. Hosting it on company infrastructure and under a company domain is a decision for the team and the director; the steps above are what the deployment itself needs.

## Current deployment (2026-11-30)
| Item | Value |
|---|---|
| URL | https://al.sedaily.ai/ (also https://d2bj9wyw7f27vv.cloudfront.net/) |
| Bucket | `atlas-lineage-demo-887078546492` (ap-northeast-2, private; direct access answers 403) |
| Distribution | `E98P1RADL4EZ2`, alias `al.sedaily.ai`, certificate `*.sedaily.ai`; `/api/*` goes to the Ask function |
| Made by | `scripts/deploy/first-setup.sh` |
| Update | `npx tsx tools/fetch-fulltext.ts && YES=1 npm run deploy:front`. Run the fetch first: the upload mirrors `site/`, so a build without `frontend/public/fulltext/` removes the full texts from the site (#95) (builds, uploads, invalidates `/` and `/index.html`; needs `.deploy-aws.json`, which is git-ignored, so copy it when deploying from another folder or worktree) |
| Remove | `YES=delete bash scripts/deploy/first-setup.sh --destroy` |
| Checked | title, first screen, terminal command, 2026 arrival, explorer article list with full text, and an Ask answer work in a browser; HTTP redirects to HTTPS; security headers present; one expected 404 (`/api/private-archive`) |

## Custom domain (al.sedaily.ai)
`YES=1 bash scripts/deploy/attach-domain.sh` points `al.sedaily.ai` at the distribution. It adds the name and the already issued `*.sedaily.ai` certificate (us-east-1) to this one distribution and creates two alias records (A, AAAA) in the `sedaily.ai` Route 53 zone. It stops without changing anything if the name already has a record that is not this distribution. `--detach` undoes it (the certificate is left alone). Run on 2026-11-30 (the first run exposed a certificate-lookup bug, fixed in this change). Checked before writing the script: the zone `sedaily.ai` is in this AWS account, the wildcard certificate is ISSUED, and `al.sedaily.ai` had no record.

## Seoul Economic Daily full texts (2026-11-30)

The app shows the full text of its 80 Seoul Economic Daily sources (approved for the app only;
wire stories are left out). The texts are not in the repository. Before `npm run build:static`,
run once on the machine that deploys:

```
npm run fetch:fulltext   # about 7 minutes, one page every 2 s (80 archive sources + the en.sedaily.com articles NEWS/PATH list); writes frontend/public/fulltext/ (git-ignored)
```

Without this step the site still works; the full-text button and `FULL` simply do not appear.
`npx tsx tools/fetch-fulltext.ts --build` rebuilds the files from the saved pages without the network.

## Ask function (serverless backend, frame)
Spec 03 task 4.3. `scripts/deploy/back-setup.sh` is a frame: without `YES=1` it prints the AWS calls it would make (IAM role limited to Bedrock invoke and logs, Lambda `atlas-lineage-ask`, reserved concurrency, Function URL, monthly budget alert) and changes nothing. `BUDGET_USD` and `BUDGET_EMAIL` (alert) and `BEDROCK_MODEL_ID` (model path on) are optional. It does not touch CloudFront; the `/api/*` behavior is a separate step. Code updates later: `YES=1 npm run deploy:back`. Status 2026-11-30: created with the model path off (no `BEDROCK_MODEL_ID`); the budget alert was waived by the owner. To turn the model on later: set `ARCHIVIST_LLM=bedrock` and `BEDROCK_MODEL_ID` on the function (`aws lambda update-function-configuration`).

Routing `/api/*` to the function: `YES=1 bash scripts/deploy/back-route.sh` adds one origin and one behavior to the live distribution (`--detach` removes them). Run on 2026-11-30; the site's `/api/ask` now reaches the function.
