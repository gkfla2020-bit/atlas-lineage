#!/usr/bin/env bash
# Creates the ask function (spec 03 task 4.3). It prints each step and changes nothing unless YES=1.
#   BUDGET_USD=50 BUDGET_EMAIL=you@example.com BEDROCK_MODEL_ID=<id> bash scripts/deploy/back-setup.sh        dry run: shows the plan
#   BUDGET_USD=50 BUDGET_EMAIL=you@example.com BEDROCK_MODEL_ID=<id> YES=1 bash scripts/deploy/back-setup.sh  creates, in this order:
# 1 IAM role (Bedrock invoke + logs only)  2 Lambda function (model path on only with BEDROCK_MODEL_ID)  3 reserved concurrency
# 4 Function URL  5 monthly AWS budget alert (only with BUDGET_USD and BUDGET_EMAIL)  6 prints the CloudFront step
# The CloudFront /api/* behavior is NOT changed by this script: the live distribution serves al.sedaily.ai.
set -euo pipefail
cd "$(dirname "$0")/../.."
REGION="${AWS_REGION:-ap-northeast-2}"
FN="${FUNCTION_NAME:-atlas-lineage-ask}"
ROLE="$FN-role"
CONCURRENCY="${CONCURRENCY:-5}"
BUDGET_USD="${BUDGET_USD:-}"; BUDGET_EMAIL="${BUDGET_EMAIL:-}"; BEDROCK_MODEL_ID="${BEDROCK_MODEL_ID:-}"
# Optional: with BEDROCK_MODEL_ID the function calls Bedrock; without it the model path stays off and every answer is the rule-based one.
# Optional: BUDGET_USD + BUDGET_EMAIL create a monthly budget alert (the owner waived it on 2026-11-30; Requirement 7.4).
MODEL_ENV="ARCHIVIST_LLM=off"; if [ -n "$BEDROCK_MODEL_ID" ]; then MODEL_ENV="ARCHIVIST_LLM=bedrock,BEDROCK_MODEL_ID=$BEDROCK_MODEL_ID"; fi
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"
echo "Account $ACCOUNT  Region $REGION  Function $FN  Reserved concurrency $CONCURRENCY  Model path: ${BEDROCK_MODEL_ID:+on}${BEDROCK_MODEL_ID:-off}  Budget alert: ${BUDGET_USD:+\$$BUDGET_USD -> $BUDGET_EMAIL}${BUDGET_USD:-none}"
run() { echo "+ $*"; if [ "${YES:-}" = "1" ]; then "$@"; fi; }

cat > /tmp/atlas-trust.json <<'JSON'
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}
JSON
cat > /tmp/atlas-policy.json <<'JSON'
{"Version":"2012-10-17","Statement":[
 {"Effect":"Allow","Action":["bedrock:InvokeModel","bedrock:InvokeModelWithResponseStream"],"Resource":"*"},
 {"Effect":"Allow","Action":["logs:CreateLogGroup","logs:CreateLogStream","logs:PutLogEvents"],"Resource":"arn:aws:logs:*:*:*"}]}
JSON
run aws iam create-role --role-name "$ROLE" --assume-role-policy-document file:///tmp/atlas-trust.json
run aws iam put-role-policy --role-name "$ROLE" --policy-name "$FN-policy" --policy-document file:///tmp/atlas-policy.json
if [ "${YES:-}" = "1" ]; then sleep 10; fi   # a new role needs a few seconds before Lambda can use it

OUT="$(mktemp -d)"
npx esbuild backend/api/ask.ts --bundle --platform=node --target=node22 --format=cjs --outfile="$OUT/index.js" --log-level=warning
(cd "$OUT" && zip -q function.zip index.js)
run aws lambda create-function --region "$REGION" --function-name "$FN" --runtime nodejs22.x --handler index.handler \
  --role "arn:aws:iam::$ACCOUNT:role/$ROLE" --timeout 30 --memory-size 512 --zip-file "fileb://$OUT/function.zip" \
  --environment "Variables={$MODEL_ENV,BEDROCK_REGION=$REGION,ARCHIVIST_DAILY_TOKENS=200000}"
run aws lambda put-function-concurrency --region "$REGION" --function-name "$FN" --reserved-concurrent-executions "$CONCURRENCY"
run aws lambda create-function-url-config --region "$REGION" --function-name "$FN" --auth-type NONE
run aws lambda add-permission --region "$REGION" --function-name "$FN" --statement-id public-url --action lambda:InvokeFunctionUrl --principal "*" --function-url-auth-type NONE

if [ -n "$BUDGET_USD" ] && [ -n "$BUDGET_EMAIL" ]; then
cat > /tmp/atlas-budget.json <<JSON
{"BudgetName":"$FN","BudgetLimit":{"Amount":"$BUDGET_USD","Unit":"USD"},"TimeUnit":"MONTHLY","BudgetType":"COST"}
JSON
cat > /tmp/atlas-notify.json <<JSON
[{"Notification":{"NotificationType":"ACTUAL","ComparisonOperator":"GREATER_THAN","Threshold":80,"ThresholdType":"PERCENTAGE"},"Subscribers":[{"SubscriptionType":"EMAIL","Address":"$BUDGET_EMAIL"}]}]
JSON
run aws budgets create-budget --account-id "$ACCOUNT" --budget file:///tmp/atlas-budget.json --notifications-with-subscribers file:///tmp/atlas-notify.json
else
  echo "(no budget alert: BUDGET_USD and BUDGET_EMAIL not set)"
fi

echo
echo "Next (not done here): add a CloudFront origin for the Function URL and a /api/* behavior (CachingDisabled, AllViewerExceptHostHeader, all methods), then invalidate. Update the code later with: YES=1 npm run deploy:back"
if [ "${YES:-}" != "1" ]; then echo "dry run: nothing was created."; fi
