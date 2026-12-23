#!/usr/bin/env bash
# Builds the release APK from source: web bundle -> media zips -> Gradle -> assets injected into
# the APK -> zipalign -> apksigner.
#
# The web assets and the two media zips are injected after Gradle on purpose: letting Gradle
# merge 100 MB of assets is what made earlier builds fragile, and 2.0.23 shipped without the
# media zips at all (every sound button was silent). scripts/verify-apk.mjs checks the result.
#
# Env: JAVA_HOME, ANDROID_HOME (or ANDROID_SDK_ROOT), KALIMNI_KEYSTORE,
#      KALIMNI_STORE_PASS, KALIMNI_KEY_PASS, KALIMNI_KEY_ALIAS.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)

: "${JAVA_HOME:=/tmp/dl/jdk}"
: "${ANDROID_HOME:=/tmp/apk/sdk}"
: "${KALIMNI_KEYSTORE:=$ROOT/keystore/android.keystore}"
: "${KALIMNI_KEY_ALIAS:=android}"
: "${KALIMNI_OUT:=$ROOT/dist}"
export JAVA_HOME ANDROID_HOME ANDROID_SDK_ROOT="$ANDROID_HOME"
PATH="$JAVA_HOME/bin:$PATH"

VERSION_CODE=$(node -p "require('$ROOT/app-version.json').versionCode")
VERSION_NAME=$(node -p "require('$ROOT/app-version.json').versionName")
APK="$KALIMNI_OUT/kalimni-$VERSION_NAME.apk"

echo "== 1/6 web bundle (versionCode $VERSION_CODE / $VERSION_NAME)"
node scripts/build-app.mjs

echo "== 2/6 gradle assembleRelease"
rm -rf www && cp -r out-app www
# assets/public is injected later, so Gradle never merges the web bundle
rm -rf android/app/src/main/assets/public
mkdir -p android/app/src/main/assets/public
( cd android && ./gradlew --no-daemon --console=plain :app:assembleRelease )

echo "== 3/6 inject web bundle + media zips into the APK"
WORK=$(mktemp -d)
APK_SRC=$(ls android/app/build/outputs/apk/release/*.apk | head -1)
cp "$APK_SRC" "$WORK/base.apk"
mkdir -p "$WORK/assets"
cp -r out-app "$WORK/assets/public"
cp media-pdf.zip media-audio.zip "$WORK/assets/"
( cd "$WORK" && zip -r -q -X -0 base.apk assets )

echo "== 4/6 zipalign"
BT="$ANDROID_HOME/build-tools/36.1.0"
"$BT/zipalign" -f -p 4 "$WORK/base.apk" "$WORK/aligned.apk"

echo "== 5/6 sign"
mkdir -p "$KALIMNI_OUT"
"$BT/apksigner" sign \
  --ks "$KALIMNI_KEYSTORE" \
  --ks-key-alias "$KALIMNI_KEY_ALIAS" \
  --ks-pass "pass:$KALIMNI_STORE_PASS" \
  --key-pass "pass:$KALIMNI_KEY_PASS" \
  --out "$APK" "$WORK/aligned.apk"

echo "== 6/6 verify"
"$BT/apksigner" verify --print-certs "$APK" | head -5
node scripts/verify-apk.mjs "$APK"
ls -l "$APK"
echo "APK: $APK"
