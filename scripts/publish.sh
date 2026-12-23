#!/usr/bin/env bash
# Publishes the built export to the gh-pages branch, which is what GitHub Pages serves.
# main stays source-only: src/, scripts/, content/ and this script are never served.
#
# .deploy keeps its git history between publishes, so a publish uploads only what
# changed. Rebuilding the whole tree every time pushed ~170 MB (all 6.7k audio clips)
# in one go, which twice died with "unexpected disconnect while reading sideband packet".
set -euo pipefail
cd "$(dirname "$0")/.."
echo "building ..."
npm run build
# version.json is generated here, from app-version.json, so it can never lag behind the APK
node scripts/gen-version.mjs
URL=$(git remote get-url origin)
if [ -d .deploy/.git ]; then
  echo "reusing .deploy — pushes only what changed"
  git -C .deploy fetch -q "$URL" gh-pages
  git -C .deploy reset -q --hard FETCH_HEAD
else
  echo "first publish: cloning gh-pages into .deploy (slow, once)"
  rm -rf .deploy
  git clone -q -b gh-pages "$URL" .deploy
fi
# the site itself: mirror out/, so removed files disappear (audio/ is kept: it lives at the repo root)
rsync -a --delete --exclude .git --exclude audio out/ .deploy/
# the audio clips live at the repo root, not in public/: copy new and newer clips only
rsync -a -u audio/ .deploy/audio/
node scripts/check-audio.mjs --deploy .deploy   # fails if any sound would 404
touch .deploy/.nojekyll       # so _next/ is served as-is
git -C .deploy add -A
if git -C .deploy diff --cached --quiet; then
  echo "nothing changed — gh-pages is already up to date"
else
  git -C .deploy -c user.email="deploy@kalimni.local" -c user.name="kalimni deploy" \
    commit -q -m "publish: $(git rev-parse --short HEAD) $(date -u +%FT%TZ)"
  if [ -n "${GITHUB_TOKEN:-}" ]; then
    git -C .deploy -c credential.helper='!f() { echo username=x-access-token; echo "password=$GITHUB_TOKEN"; }; f' push -q "$URL" HEAD:gh-pages
  else
    git -C .deploy push -q "$URL" HEAD:gh-pages
  fi
  echo "pushed $(git -C .deploy rev-parse --short HEAD) to gh-pages"
fi
echo "published to gh-pages — Pages rebuilds it in about a minute"
