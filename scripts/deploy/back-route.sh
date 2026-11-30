#!/usr/bin/env bash
# Routes /api/* on the site's CloudFront distribution to the ask function's Function URL (spec 03, Requirement 7.1).
# Adds one origin and one behavior (no cache, all methods, viewer headers except Host). Touches nothing else.
# This changes the LIVE distribution that serves the public site, so it prints the plan unless YES=1.
#   YES=1 bash scripts/deploy/back-route.sh            add
#   YES=1 bash scripts/deploy/back-route.sh --detach   remove the origin and the behavior again
set -euo pipefail
cd "$(dirname "$0")/../.."
REGION="${AWS_REGION:-ap-northeast-2}"
FN="${FUNCTION_NAME:-atlas-lineage-ask}"
STATE=".deploy-aws.json"
[ -f "$STATE" ] || { echo "No $STATE: copy it from the folder that ran scripts/deploy/first-setup.sh."; exit 1; }
ID="$(python3 -c "import json;print(json.load(open('$STATE'))['id'])")"
URL="$(aws lambda get-function-url-config --region "$REGION" --function-name "$FN" --query FunctionUrl --output text)"
HOST="$(echo "$URL" | sed -E 's#https://([^/]+)/?#\1#')"
MODE="attach"; [ "${1:-}" = "--detach" ] && MODE="detach"
echo "Distribution $ID  Function URL host $HOST  Mode $MODE"
[ "${YES:-}" = "1" ] || { echo "dry run: set YES=1 to change the distribution"; exit 0; }

aws cloudfront get-distribution-config --id "$ID" --output json > /tmp/atlas-route-cfg.json
ETAG="$(python3 -c "import json;print(json.load(open('/tmp/atlas-route-cfg.json'))['ETag'])")"
MODE="$MODE" HOST="$HOST" python3 - <<'PY'
import json, os
c = json.load(open('/tmp/atlas-route-cfg.json'))['DistributionConfig']
OID = 'lambda-ask'
origins = [o for o in c['Origins']['Items'] if o['Id'] != OID]
behaviors = [b for b in c.get('CacheBehaviors', {}).get('Items', []) if b['PathPattern'] != '/api/*']
if os.environ['MODE'] == 'attach':
    origins.append({
        'Id': OID, 'DomainName': os.environ['HOST'], 'OriginPath': '', 'CustomHeaders': {'Quantity': 0},
        'CustomOriginConfig': {'HTTPPort': 80, 'HTTPSPort': 443, 'OriginProtocolPolicy': 'https-only',
                               'OriginSslProtocols': {'Quantity': 1, 'Items': ['TLSv1.2']}, 'OriginReadTimeout': 30, 'OriginKeepaliveTimeout': 5},
        'ConnectionAttempts': 3, 'ConnectionTimeout': 10, 'OriginShield': {'Enabled': False}})
    behaviors.append({
        'PathPattern': '/api/*', 'TargetOriginId': OID, 'ViewerProtocolPolicy': 'https-only',
        'AllowedMethods': {'Quantity': 7, 'Items': ['GET', 'HEAD', 'OPTIONS', 'PUT', 'PATCH', 'POST', 'DELETE'], 'CachedMethods': {'Quantity': 2, 'Items': ['GET', 'HEAD']}},
        'Compress': True, 'SmoothStreaming': False, 'LambdaFunctionAssociations': {'Quantity': 0}, 'FunctionAssociations': {'Quantity': 0},
        'FieldLevelEncryptionId': '',
        'CachePolicyId': '4135ea2d-6df8-44a3-9df3-4b5a84be39ad',          # Managed-CachingDisabled
        'OriginRequestPolicyId': 'b689b0a8-53d0-40ab-baf2-68738e2966ac'})  # Managed-AllViewerExceptHostHeader
c['Origins'] = {'Quantity': len(origins), 'Items': origins}
c['CacheBehaviors'] = {'Quantity': len(behaviors), 'Items': behaviors} if behaviors else {'Quantity': 0}
json.dump(c, open('/tmp/atlas-route-new.json', 'w'))
PY
aws cloudfront update-distribution --id "$ID" --if-match "$ETAG" --distribution-config file:///tmp/atlas-route-new.json --query Distribution.Status --output text
echo "Waiting for CloudFront to apply the change (a few minutes)..."
aws cloudfront wait distribution-deployed --id "$ID"
echo "Done. Check: curl -s -X POST https://<your domain>/api/ask -d '{\"question\":\"Where is Daewoo International now?\",\"lang\":\"en\"}'"
