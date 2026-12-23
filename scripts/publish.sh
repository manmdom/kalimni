#!/usr/bin/env bash
# Publishes the built export to the gh-pages branch, which is what GitHub Pages serves.
# main stays source-only: src/, scripts/, content/ and this script are never served.
set -euo pipefail
cd "$(dirname "$0")/.."
echo "building ..."
npm run build
# version.json is generated here, from app-version.json, so it can never lag behind the APK
node scripts/gen-version.mjs
rm -rf .deploy && mkdir .deploy
cp -r out/. .deploy/
cp -r audio .deploy/          # the audio clips live at the repo root, not in public/
node scripts/check-audio.mjs --deploy .deploy   # fails if any sound would 404
touch .deploy/.nojekyll       # so _next/ is served as-is
git -C .deploy init -q
git -C .deploy config user.email "deploy@kalimni.local"
git -C .deploy config user.name "kalimni deploy"
git -C .deploy add -A
git -C .deploy commit -q -m "publish: $(git rev-parse --short HEAD) $(date -u +%FT%TZ)"
URL=$(git remote get-url origin)
if [ -n "${GITHUB_TOKEN:-}" ]; then
  git -C .deploy -c credential.helper='!f() { echo username=x-access-token; echo "password=$GITHUB_TOKEN"; }; f' push -f "$URL" HEAD:gh-pages
else
  git -C .deploy push -f "$URL" HEAD:gh-pages
fi
rm -rf .deploy
echo "published to gh-pages — Pages rebuilds it in about a minute"
