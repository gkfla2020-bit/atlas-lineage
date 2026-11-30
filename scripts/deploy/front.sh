#!/usr/bin/env bash
# Updates the live static site: build, upload to the existing bucket, invalidate the CloudFront cache.
# Does not create anything. First time on an account: scripts/deploy/first-setup.sh. Domain: scripts/deploy/attach-domain.sh.
#   YES=1 bash scripts/deploy/front.sh     (or: npm run deploy:front, it still asks unless YES=1)
# Needs: aws CLI, Node 20.9+, npm ci already run, and .deploy-aws.json (written by first-setup.sh; copy it if you deploy from another folder)
# or the environment variable DISTRIBUTION_ID (what .github/workflows/deploy.yml does).
set -euo pipefail
cd "$(dirname "$0")/../.."

REGION="${AWS_REGION:-ap-northeast-2}"
STATE=".deploy-aws.json"
# CI passes the distribution id in DISTRIBUTION_ID; a local run reads it from the state file.
if [ -n "${DISTRIBUTION_ID:-}" ]; then
  ID="$DISTRIBUTION_ID"
else
  [ -f "$STATE" ] || { echo "No $STATE: run scripts/deploy/first-setup.sh first, copy the file from the folder that ran it, or set DISTRIBUTION_ID."; exit 1; }
  ID="$(python3 -c "import json;print(json.load(open('$STATE'))['id'])")"
fi
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"
BUCKET="${BUCKET:-atlas-lineage-demo-$ACCOUNT}"
echo "AWS identity: $(aws sts get-caller-identity --query Arn --output text)"
echo "Bucket: $BUCKET  Distribution: $ID  Commit: $(git rev-parse --short HEAD)  Branch: $(git branch --show-current || true)"
git diff --quiet HEAD -- 2>/dev/null || echo "WARNING: uncommitted changes are included in this build."

a="${YES:-}"
[ "$a" = "1" ] || [ "$a" = "y" ] || { read -r -p "Upload this build to $BUCKET and invalidate the cache? (y/N) " a || a=""; }
[ "$a" = "y" ] || [ "$a" = "1" ] || { echo "cancelled (no answer received; use YES=1)"; exit 1; }

npm run build:static
aws s3 sync site/ "s3://$BUCKET" --delete --exclude "_next/static/*" --cache-control "public, max-age=300" --no-progress
aws s3 sync site/_next/static "s3://$BUCKET/_next/static" --delete --cache-control "public, max-age=31536000, immutable" --no-progress
aws cloudfront create-invalidation --distribution-id "$ID" --paths "/" "/index.html" --query Invalidation.Status --output text
echo "Uploaded. Cache invalidation started (a minute or so)."
