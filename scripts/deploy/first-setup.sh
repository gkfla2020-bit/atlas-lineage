#!/usr/bin/env bash
# Deploys the static site to a NEW private S3 bucket behind a NEW CloudFront distribution (default *.cloudfront.net name).
# It creates only new resources, changes no DNS, and touches nothing that exists. Run it yourself: it asks before it creates anything.
#   bash scripts/deploy/first-setup.sh            create the site the first time; asks first (YES=1 answers it). To update later use scripts/deploy/front.sh
#   YES=delete bash scripts/deploy/first-setup.sh --destroy   remove the distribution and the bucket again
# Needs: aws CLI with permissions for S3 and CloudFront, Node 20.9+, npm ci already run.
set -euo pipefail
cd "$(dirname "$0")/../.."

REGION="${AWS_REGION:-ap-northeast-2}"
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"
BUCKET="${BUCKET:-atlas-lineage-demo-$ACCOUNT}"
STATE=".deploy-aws.json"   # git-ignored: remembers the distribution id
echo "AWS identity: $(aws sts get-caller-identity --query Arn --output text)"
echo "Bucket: $BUCKET ($REGION)"

if [ "${1:-}" = "--destroy" ]; then
  a="${YES:-}"
  [ "$a" = "delete" ] || { read -r -p "Delete the CloudFront distribution and the bucket $BUCKET? (type 'delete') " a || a=""; }
  [ "$a" = "delete" ] || { echo "cancelled"; exit 1; }
  if [ -f "$STATE" ]; then
    ID="$(python3 -c "import json;print(json.load(open('$STATE'))['id'])")"
    ETAG="$(aws cloudfront get-distribution-config --id "$ID" --query ETag --output text)"
    aws cloudfront get-distribution-config --id "$ID" --query DistributionConfig | python3 -c "import json,sys;c=json.load(sys.stdin);c['Enabled']=False;json.dump(c,open('/tmp/atlas-dist-off.json','w'))"
    aws cloudfront update-distribution --id "$ID" --if-match "$ETAG" --distribution-config file:///tmp/atlas-dist-off.json >/dev/null
    aws cloudfront wait distribution-deployed --id "$ID"
    ETAG="$(aws cloudfront get-distribution-config --id "$ID" --query ETag --output text)"
    aws cloudfront delete-distribution --id "$ID" --if-match "$ETAG"
    rm -f "$STATE"
  fi
  aws s3 rm "s3://$BUCKET" --recursive || true
  aws s3api delete-bucket --bucket "$BUCKET" --region "$REGION" || true
  echo "removed"; exit 0
fi

# Without a terminal (for example when started from an assistant session) the question cannot be answered: use YES=1.
a="${YES:-}"
[ "$a" = "1" ] || [ "$a" = "y" ] || { read -r -p "Create/update bucket $BUCKET and a CloudFront distribution in account $ACCOUNT? (y/N) " a || a=""; }
[ "$a" = "y" ] || [ "$a" = "1" ] || { echo "cancelled (no answer received; use: YES=1 bash scripts/deploy/first-setup.sh)"; exit 1; }

npm run build:static

# 1) private bucket
if ! aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  aws s3api create-bucket --bucket "$BUCKET" --region "$REGION" --create-bucket-configuration LocationConstraint="$REGION"
fi
aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

# 2) upload: hashed assets cached for a year, everything else for five minutes
aws s3 sync site/ "s3://$BUCKET" --delete --exclude "_next/static/*" --cache-control "public, max-age=300"
aws s3 sync site/_next/static "s3://$BUCKET/_next/static" --delete --cache-control "public, max-age=31536000, immutable"

# 3) CloudFront (only if this script has not made one yet)
if [ ! -f "$STATE" ]; then
  OAC="$(aws cloudfront create-origin-access-control --origin-access-control-config "Name=atlas-lineage-$ACCOUNT,Description=ATLAS Lineage demo,SigningProtocol=sigv4,SigningBehavior=always,OriginAccessControlOriginType=s3" --query OriginAccessControl.Id --output text)"
  cat > /tmp/atlas-rhp.json <<JSON
{"Name":"atlas-lineage-security-$ACCOUNT","SecurityHeadersConfig":{"ContentTypeOptions":{"Override":true},"FrameOptions":{"FrameOption":"SAMEORIGIN","Override":true},"ReferrerPolicy":{"ReferrerPolicy":"strict-origin-when-cross-origin","Override":true}}}
JSON
  RHP="$(aws cloudfront create-response-headers-policy --response-headers-policy-config file:///tmp/atlas-rhp.json --query ResponseHeadersPolicy.Id --output text)"
  cat > /tmp/atlas-dist.json <<JSON
{
  "CallerReference": "atlas-lineage-$(date +%s)",
  "Comment": "ATLAS Lineage demo (Kiroween 2026)",
  "Enabled": true,
  "DefaultRootObject": "index.html",
  "HttpVersion": "http2and3",
  "PriceClass": "PriceClass_200",
  "Origins": { "Quantity": 1, "Items": [ {
    "Id": "s3-atlas-lineage",
    "DomainName": "$BUCKET.s3.$REGION.amazonaws.com",
    "OriginAccessControlId": "$OAC",
    "S3OriginConfig": { "OriginAccessIdentity": "" }
  } ] },
  "DefaultCacheBehavior": {
    "TargetOriginId": "s3-atlas-lineage",
    "ViewerProtocolPolicy": "redirect-to-https",
    "Compress": true,
    "AllowedMethods": { "Quantity": 2, "Items": ["GET", "HEAD"], "CachedMethods": { "Quantity": 2, "Items": ["GET", "HEAD"] } },
    "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6",
    "ResponseHeadersPolicyId": "$RHP"
  },
  "CustomErrorResponses": { "Quantity": 1, "Items": [ { "ErrorCode": 403, "ResponsePagePath": "/404.html", "ResponseCode": "404", "ErrorCachingMinTTL": 10 } ] }
}
JSON
  OUT="$(aws cloudfront create-distribution --distribution-config file:///tmp/atlas-dist.json --output json)"
  ID="$(echo "$OUT" | python3 -c "import json,sys;print(json.load(sys.stdin)['Distribution']['Id'])")"
  ARN="$(echo "$OUT" | python3 -c "import json,sys;print(json.load(sys.stdin)['Distribution']['ARN'])")"
  DOMAIN="$(echo "$OUT" | python3 -c "import json,sys;print(json.load(sys.stdin)['Distribution']['DomainName'])")"
  echo "{\"id\":\"$ID\",\"arn\":\"$ARN\",\"domain\":\"$DOMAIN\"}" > "$STATE"
  cat > /tmp/atlas-policy.json <<JSON
{"Version":"2012-10-17","Statement":[{"Sid":"AllowCloudFrontRead","Effect":"Allow","Principal":{"Service":"cloudfront.amazonaws.com"},"Action":"s3:GetObject","Resource":"arn:aws:s3:::$BUCKET/*","Condition":{"StringEquals":{"AWS:SourceArn":"$ARN"}}}]}
JSON
  aws s3api put-bucket-policy --bucket "$BUCKET" --policy file:///tmp/atlas-policy.json
fi

ID="$(python3 -c "import json;print(json.load(open('$STATE'))['id'])")"
DOMAIN="$(python3 -c "import json;print(json.load(open('$STATE'))['domain'])")"
aws cloudfront create-invalidation --distribution-id "$ID" --paths "/" "/index.html" >/dev/null
echo "Waiting for CloudFront to finish deploying (about 5 to 10 minutes)..."
aws cloudfront wait distribution-deployed --id "$ID"
echo
echo "Working URL: https://$DOMAIN/"
