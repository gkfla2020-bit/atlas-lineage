#!/usr/bin/env bash
# Updates the ask function code: bundle backend/api/ask.ts, zip, upload. Creates nothing (first time: back-setup.sh).
#   YES=1 bash scripts/deploy/back.sh      (or: YES=1 npm run deploy:back)
# Prints what it would do unless YES=1.
set -euo pipefail
cd "$(dirname "$0")/../.."
REGION="${AWS_REGION:-ap-northeast-2}"
FN="${FUNCTION_NAME:-atlas-lineage-ask}"
OUT="$(mktemp -d)"
npx esbuild backend/api/ask.ts --bundle --platform=node --target=node22 --format=cjs --outfile="$OUT/index.js" --log-level=warning
(cd "$OUT" && zip -q function.zip index.js)
echo "Bundle: $(du -h "$OUT/function.zip" | cut -f1)  Function: $FN ($REGION)  Commit: $(git rev-parse --short HEAD)"
git diff --quiet HEAD -- 2>/dev/null || echo "WARNING: uncommitted changes are included."
[ "${YES:-}" = "1" ] || { echo "dry run: set YES=1 to upload"; exit 0; }
aws lambda update-function-code --region "$REGION" --function-name "$FN" --zip-file "fileb://$OUT/function.zip" --query LastModified --output text
aws lambda wait function-updated --region "$REGION" --function-name "$FN"
echo "Updated."
