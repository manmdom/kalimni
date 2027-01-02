#!/usr/bin/env bash
# CI half of scripts/build-apk.sh: the APK Gradle just produced gets the web bundle and the two
# media zips injected, then it is aligned and signed with the release keystore.
# Secrets arrive as env (KEYSTORE_B64, STORE_PASS, KEY_PASS) and are never echoed.
set -euo pipefail
cd "$(dirname "$0")/.."

: "${ANDROID_HOME:?ANDROID_HOME is required}"
: "${KEYSTORE_B64:?KEYSTORE_B64 is required}"
: "${STORE_PASS:?STORE_PASS is required}"

VERSION_NAME=$(node -p "require('./app-version.json').versionName")
KS=keystore/android.keystore
OUT=dist
APK="$OUT/kalimni-$VERSION_NAME.apk"
mkdir -p keystore "$OUT"

printf '%s' "$KEYSTORE_B64" | base64 -d > "$KS"
chmod 600 "$KS"

BT="$ANDROID_HOME/build-tools/36.1.0"
[ -x "$BT/apksigner" ] || BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
echo "build-tools: $BT"

WORK=$(mktemp -d)
APK_SRC=$(ls android/app/build/outputs/apk/release/*.apk | head -1)
echo "gradle apk: $APK_SRC"
cp "$APK_SRC" "$WORK/base.apk"
mkdir -p "$WORK/assets"
cp -r out-app "$WORK/assets/public"
cp media-audio.zip media-pdf.zip "$WORK/assets/"
( cd "$WORK" && zip -r -q -X -0 base.apk assets )

"$BT/zipalign" -f -p 4 "$WORK/base.apk" "$WORK/aligned.apk"

sign() {
  "$BT/apksigner" sign --ks "$KS" --ks-key-alias android \
    --ks-pass "pass:$1" --key-pass "pass:$2" \
    --out "$WORK/signed.apk" "$WORK/aligned.apk"
}
# store and key passwords are separate secrets; try the sensible combinations once
if sign "$STORE_PASS" "${KEY_PASS:-$STORE_PASS}"; then
  :
elif sign "$STORE_PASS" "$STORE_PASS"; then
  :
elif sign "${KEY_PASS:-$STORE_PASS}" "$STORE_PASS"; then
  :
else
  echo "SIGNING FAILED: neither password combination opened the keystore" >&2
  exit 1
fi
cp "$WORK/signed.apk" "$APK"

"$BT/apksigner" verify --print-certs "$APK" | head -5
node scripts/verify-apk.mjs "$APK"
ls -la "$APK"
