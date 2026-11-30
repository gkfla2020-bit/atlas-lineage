#!/usr/bin/env bash
# One-time setup so GitHub Actions can update the live site (.github/workflows/deploy.yml). A person runs it with
# AWS credentials that may manage IAM (for example an admin profile); the deploy itself never needs them.
#   DRY_RUN=1 bash scripts/deploy/ci-setup.sh      print the two JSON documents and change nothing (no AWS call)
#   bash scripts/deploy/ci-setup.sh                create or update the role; asks first (YES=1 answers it)
# It creates ONE role, `atlas-lineage-gha-deploy`, that only the main branch of this repository can assume
# (GitHub OIDC; the provider token.actions.githubusercontent.com must already exist in the account), allowed to:
#   list and write the site bucket, and invalidate the site's CloudFront distribution. Nothing else.
# It is safe to run again: an existing role gets the same trust and permissions again. It does not set the
# GitHub variable; the last line prints that command for you to run.
set -euo pipefail
cd "$(dirname "$0")/../.."

REPO="${REPO:-gkfla2020-bit/atlas-lineage}"
ROLE="${ROLE:-atlas-lineage-gha-deploy}"
DIST_ID="${DISTRIBUTION_ID:-E98P1RADL4EZ2}"
if [ "${DRY_RUN:-}" = "1" ]; then
  ACCOUNT="${ACCOUNT_ID:-<ACCOUNT_ID>}"
else
  ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"
  echo "AWS identity: $(aws sts get-caller-identity --query Arn --output text)"
fi
BUCKET="${BUCKET:-atlas-lineage-demo-$ACCOUNT}"
PROVIDER="arn:aws:iam::$ACCOUNT:oidc-provider/token.actions.githubusercontent.com"
ROLE_ARN="arn:aws:iam::$ACCOUNT:role/$ROLE"

TRUST="$(cat <<JSON
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Federated": "$PROVIDER" },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:$REPO:ref:refs/heads/main"
        }
      }
    }
  ]
}
JSON
)"

POLICY="$(cat <<JSON
{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "ListSiteBucket", "Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::$BUCKET" },
    { "Sid": "WriteSiteObjects", "Effect": "Allow", "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"], "Resource": "arn:aws:s3:::$BUCKET/*" },
    { "Sid": "InvalidateCache", "Effect": "Allow", "Action": "cloudfront:CreateInvalidation", "Resource": "arn:aws:cloudfront::$ACCOUNT:distribution/$DIST_ID" }
  ]
}
JSON
)"

echo "Role: $ROLE_ARN"
echo "--- trust policy ---"
echo "$TRUST"
echo "--- permissions policy ---"
echo "$POLICY"

if [ "${DRY_RUN:-}" = "1" ]; then
  echo "DRY_RUN=1: nothing was changed."
  exit 0
fi

aws iam get-open-id-connect-provider --open-id-connect-provider-arn "$PROVIDER" >/dev/null \
  || { echo "The GitHub OIDC provider $PROVIDER does not exist in this account. Create it first (IAM > Identity providers)."; exit 1; }

a="${YES:-}"
[ "$a" = "1" ] || [ "$a" = "y" ] || { read -r -p "Create or update the role $ROLE in account $ACCOUNT? (y/N) " a || a=""; }
[ "$a" = "y" ] || [ "$a" = "1" ] || { echo "cancelled (no answer received; use YES=1)"; exit 1; }

if aws iam get-role --role-name "$ROLE" >/dev/null 2>&1; then
  aws iam update-assume-role-policy --role-name "$ROLE" --policy-document "$TRUST"
  echo "updated the trust policy of $ROLE"
else
  aws iam create-role --role-name "$ROLE" --assume-role-policy-document "$TRUST" \
    --description "GitHub Actions deploy of the ATLAS Lineage static site (main branch only)" --max-session-duration 3600 >/dev/null
  echo "created $ROLE"
fi
aws iam put-role-policy --role-name "$ROLE" --policy-name atlas-lineage-site-deploy --policy-document "$POLICY"
echo "attached the permissions policy"
echo
echo "Last step (a repository admin runs it once):"
echo "  gh variable set AWS_DEPLOY_ROLE_ARN --repo $REPO --body $ROLE_ARN"
