#!/usr/bin/env bash
# Every site publish must be followed by an app build from the same source, with versionCode +1.
# (محمد، 23 ديسمبر: «لازم كل تغيير في الموقع يتبعه تحديث في التطبيق».)
#
# This script does the app half:
#   1. bump app-version.json (versionCode +1, versionName patch +1) unless --no-bump
#   2. build + sign the APK with scripts/build-apk.sh (same keystore, same fingerprint)
#   3. check the signing certificate against the expected SHA-256
#   4. print size, file counts and the fingerprint, and stop
#   5. only with --publish (and a typed "yes") create the GitHub release and upload the APK
#
# Usage:
#   bash scripts/release-app.sh                 # build only, never publishes
#   bash scripts/release-app.sh --no-bump       # rebuild the current version
#   bash scripts/release-app.sh --publish --notes-file /tmp/notes.md
#
# Env: GITHUB_TOKEN (needed only for --publish), KALIMNI_KEYSTORE, KALIMNI_STORE_PASS,
#      KALIMNI_KEY_PASS, KALIMNI_KEY_ALIAS, ANDROID_HOME, JAVA_HOME.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)

PUBLISH=0
BUMP=1
NOTES_FILE=""
while [ $# -gt 0 ]; do
  case "$1" in
    --publish) PUBLISH=1 ;;
    --no-bump) BUMP=0 ;;
    --notes-file) NOTES_FILE="$2"; shift ;;
    *) echo "unknown flag: $1"; exit 2 ;;
  esac
  shift
done

EXPECTED_SHA256="${KALIMNI_CERT_SHA256:-a24b0f491f430fcfc2ac2b706a216d755f556beaa886bb6ae638bb4e366e5bd0b}"

if [ "$BUMP" = "1" ]; then
  node - <<'JS'
const fs = require('fs');
const p = 'app-version.json';
const v = JSON.parse(fs.readFileSync(p, 'utf8'));
const [maj, min, pat] = String(v.versionName).split('.').map(Number);
v.versionCode = Number(v.versionCode) + 1;
v.versionName = `${maj}.${min}.${(pat || 0) + 1}`;
fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
console.log(`version -> ${v.versionName} (versionCode ${v.versionCode})`);
JS
fi

VERSION_CODE=$(node -p "require('./app-version.json').versionCode")
VERSION_NAME=$(node -p "require('./app-version.json').versionName")
APK="dist/kalimni-$VERSION_NAME.apk"

echo "== build APK $VERSION_NAME (versionCode $VERSION_CODE)"
bash scripts/build-apk.sh

[ -f "$APK" ] || { echo "RELEASE FAIL: no APK at $APK"; exit 1; }

echo "== signing certificate"
CERT=$(ls "$ANDROID_HOME"/build-tools/*/apksigner 2>/dev/null | head -1)
CERT=${CERT:-$ANDROID_HOME/build-tools/36.1.0/apksigner}
SHA=$("$CERT" verify --print-certs "$APK" | grep -oE '[0-9a-f]{64}' | head -1)
if [ "$SHA" != "$EXPECTED_SHA256" ]; then
  echo "RELEASE FAIL: signing certificate is $SHA, expected $EXPECTED_SHA256"
  echo "An APK signed with a different key cannot upgrade an installed copy."
  exit 1
fi
echo "  ok  certificate $SHA"

BYTES=$(stat -c %s "$APK")
echo "== ready: $APK"
echo "   size      $(awk -v b="$BYTES" 'BEGIN{printf "%.1f MB", b/1048576}')"
echo "   version   $VERSION_NAME / versionCode $VERSION_CODE"
echo "   audio     $(ls audio/*.mp3 | wc -l) mp3"
echo "   pdf       $(ls public/pdf/*.pdf | wc -l) pdf"

if [ "$PUBLISH" != "1" ]; then
  echo
  echo "not published. To publish the release:"
  echo "  GITHUB_TOKEN=... bash scripts/release-app.sh --no-bump --publish --notes-file NOTES.md"
  exit 0
fi

: "${GITHUB_TOKEN:?GITHUB_TOKEN is required with --publish}"
REPO=$(git remote get-url origin | sed -E 's#.*github.com[:/]([^/]+/[^/.]+)(\.git)?#\1#')
TAG="v$VERSION_NAME"
NOTES=$(mktemp)
if [ -n "$NOTES_FILE" ] && [ -f "$NOTES_FILE" ]; then
  cp "$NOTES_FILE" "$NOTES"
else
  printf 'kalimni %s (versionCode %s)\n\nما تغيّر في الموقع قبل هذا الإصدار:\n\n' "$VERSION_NAME" "$VERSION_CODE" > "$NOTES"
  git log --no-merges --pretty='- %s' "$(git describe --tags --abbrev=0 --match 'stable-*' 2>/dev/null || echo HEAD~5)"..HEAD >> "$NOTES" || true
fi

echo
echo "about to publish $TAG to $REPO with these notes:"
sed -n '1,20p' "$NOTES"
printf 'type yes to publish: '
read -r ANSWER
[ "$ANSWER" = "yes" ] || { echo "aborted, nothing published"; exit 1; }

BODY=$(node -e 'const fs=require("fs");process.stdout.write(JSON.stringify({tag_name:process.argv[1],name:"kalimni "+process.argv[2],body:fs.readFileSync(process.argv[3],"utf8")}))' "$TAG" "$VERSION_NAME" "$NOTES")
RELEASE_JSON=$(curl -sS -X POST \
  -H "authorization: Bearer $GITHUB_TOKEN" \
  -H "accept: application/vnd.github+json" \
  "https://api.github.com/repos/$REPO/releases" -d "$BODY")
UPLOAD=$(printf '%s' "$RELEASE_JSON" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);if(!j.upload_url){console.error(s);process.exit(1)}process.stdout.write(j.upload_url.replace(/\{.*\}$/,""))})')
curl -sS -X POST -H "authorization: Bearer $GITHUB_TOKEN" -H "content-type: application/vnd.android.package-archive" \
  --data-binary "@$APK" "$UPLOAD?name=$(basename "$APK")" > /tmp/release-asset.json
URL=$(node -e 'const j=require("/tmp/release-asset.json");process.stdout.write(j.browser_download_url||"")')
echo "asset: $URL"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -L "$URL")
echo "asset HTTP $CODE"
[ "$CODE" = "200" ] || { echo "RELEASE FAIL: asset did not come back 200"; exit 1; }
echo "published $TAG"
