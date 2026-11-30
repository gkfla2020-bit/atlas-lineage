#!/usr/bin/env bash
# Points a name under a Route 53 zone you manage (default al.sedaily.ai) at the ATLAS Lineage CloudFront distribution made by scripts/deploy/first-setup.sh.
# It changes only: this one distribution (adds the name and an already issued wildcard certificate) and two new alias records (A and AAAA).
# It refuses to run if the name already has a record that does not point at this distribution.
#   YES=1 bash scripts/deploy/attach-domain.sh            attach
#   YES=1 bash scripts/deploy/attach-domain.sh --detach   remove the two records and the name from the distribution (the certificate is left alone)
set -euo pipefail
cd "$(dirname "$0")/../.."

DOMAIN="${DOMAIN:-al.sedaily.ai}"
ZONE_NAME="${ZONE:-${DOMAIN#*.}}"
STATE=".deploy-aws.json"
CF_ALIAS_ZONE="Z2FDTNDATAQYW2"   # the fixed hosted zone id of every CloudFront alias target
[ -f "$STATE" ] || { echo "No $STATE: run scripts/deploy/first-setup.sh first."; exit 1; }
ID="$(python3 -c "import json;print(json.load(open('$STATE'))['id'])")"
CF_DOMAIN="$(python3 -c "import json;print(json.load(open('$STATE'))['domain'])")"
ZONE_ID="$(aws route53 list-hosted-zones-by-name --dns-name "$ZONE_NAME." --query "HostedZones[?Name=='$ZONE_NAME.'].Id | [0]" --output text | sed 's#/hostedzone/##')"
[ -n "$ZONE_ID" ] && [ "$ZONE_ID" != "None" ] || { echo "No Route 53 hosted zone for $ZONE_NAME in this account."; exit 1; }
echo "AWS identity: $(aws sts get-caller-identity --query Arn --output text)"
echo "Name: $DOMAIN  Zone: $ZONE_NAME ($ZONE_ID)  Distribution: $ID ($CF_DOMAIN)"

ask() { local a="${YES:-}"; [ "$a" = "1" ] || [ "$a" = "y" ] || { read -r -p "$1 (y/N) " a || a=""; }; [ "$a" = "y" ] || [ "$a" = "1" ] || { echo "cancelled (use YES=1 to answer)"; exit 1; }; }

change() { # $1 = UPSERT or DELETE
  cat > /tmp/atlas-r53.json <<JSON
{"Changes":[
 {"Action":"$1","ResourceRecordSet":{"Name":"$DOMAIN.","Type":"A","AliasTarget":{"HostedZoneId":"$CF_ALIAS_ZONE","DNSName":"$CF_DOMAIN.","EvaluateTargetHealth":false}}},
 {"Action":"$1","ResourceRecordSet":{"Name":"$DOMAIN.","Type":"AAAA","AliasTarget":{"HostedZoneId":"$CF_ALIAS_ZONE","DNSName":"$CF_DOMAIN.","EvaluateTargetHealth":false}}}
]}
JSON
  aws route53 change-resource-record-sets --hosted-zone-id "$ZONE_ID" --change-batch file:///tmp/atlas-r53.json >/dev/null
}

setdist() { # $1 = attach or detach
  local etag cert
  cert="$(aws acm list-certificates --region us-east-1 --certificate-statuses ISSUED --query "CertificateSummaryList[?DomainName=='*.$ZONE_NAME'].CertificateArn" --output text | head -n1)"  # no "| [0]": the query runs once per page, so it would print "None" for every page without a match
  aws cloudfront get-distribution-config --id "$ID" --output json > /tmp/atlas-cfg.json
  etag="$(python3 -c "import json;print(json.load(open('/tmp/atlas-cfg.json'))['ETag'])")"
  MODE="$1" CERT="$cert" DOMAIN="$DOMAIN" python3 - <<'PY'
import json, os
c = json.load(open('/tmp/atlas-cfg.json'))['DistributionConfig']
if os.environ['MODE'] == 'attach':
    cert = os.environ['CERT']
    if not cert or cert == 'None':
        raise SystemExit('No ISSUED wildcard certificate in us-east-1 for this zone.')
    c['Aliases'] = {'Quantity': 1, 'Items': [os.environ['DOMAIN']]}
    c['ViewerCertificate'] = {'ACMCertificateArn': cert, 'SSLSupportMethod': 'sni-only', 'MinimumProtocolVersion': 'TLSv1.2_2021'}
else:
    c['Aliases'] = {'Quantity': 0}
    c['ViewerCertificate'] = {'CloudFrontDefaultCertificate': True}
json.dump(c, open('/tmp/atlas-cfg-new.json', 'w'))
PY
  aws cloudfront update-distribution --id "$ID" --if-match "$etag" --distribution-config file:///tmp/atlas-cfg-new.json >/dev/null
  echo "Waiting for CloudFront to apply the change (a few minutes)..."
  aws cloudfront wait distribution-deployed --id "$ID"
}

if [ "${1:-}" = "--detach" ]; then
  ask "Remove $DOMAIN from the distribution and delete its two alias records?"
  change DELETE || true
  setdist detach
  echo "detached"; exit 0
fi

# Refuse to overwrite a name that already points somewhere else.
# (Route 53 lists records in pages and --query runs once per page, so start at the name and read a few records as one page.)
RECS="$(aws route53 list-resource-record-sets --hosted-zone-id "$ZONE_ID" --start-record-name "$DOMAIN" --max-items 20 --query "ResourceRecordSets[?Name=='$DOMAIN.' && (Type=='A' || Type=='AAAA' || Type=='CNAME')].[Type, AliasTarget.DNSName, ResourceRecords[0].Value]" --output text | grep -v '^None$' || true)"
if [ -n "$(echo "$RECS" | tr -d '[:space:]')" ]; then
  if echo "$RECS" | grep -qi "$CF_DOMAIN"; then
    echo "$DOMAIN already points at this distribution; continuing (idempotent)."
  else
    echo "STOP: $DOMAIN already has a DNS record that is not this distribution:"; echo "$RECS"; echo "Nothing was changed."; exit 1
  fi
fi
ask "Attach $DOMAIN to distribution $ID (adds the name + the issued wildcard certificate; creates alias A and AAAA records)?"
setdist attach
change UPSERT
echo
echo "Done. DNS changes can take a few minutes to reach every resolver."
echo "Working URL: https://$DOMAIN/"
