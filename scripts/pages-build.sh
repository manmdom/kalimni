#!/usr/bin/env bash
# Builds the site for a domain root (Cloudflare Pages: kalimni.pages.dev), where every path is
# '/...' instead of '/kalimni/...'. The GitHub Pages build is untouched (scripts/publish.sh).
set -euo pipefail
cd "$(dirname "$0")/.."
export KALIMNI_ROOT=1
npx next build
node scripts/pwa.mjs
node scripts/check-inline-scripts.mjs
node scripts/check-audio.mjs
# Next rewrites its own asset URLs for the base path; these it does not: font urls inside the
# css, the manifest, and the few absolute links the app builds by hand.
grep -rl '/kalimni/' out --include='*.html' --include='*.css' --include='*.js' --include='*.json' --include='*.webmanifest' --include='*.txt' 2>/dev/null | while read -r f; do
  sed -i "s#/kalimni/#/#g" "$f"
done || true
grep -rl '"/kalimni"' out --include='*.html' --include='*.js' --include='*.json' --include='*.webmanifest' 2>/dev/null | while read -r f; do
  sed -i 's#"/kalimni"#"/"#g' "$f"
done || true
# the clips and pdfs are served from the root of the deployment, not from the repo
rm -rf out/audio
cp -r audio out/audio
# podcast episodes stream from the site, never from the APK bundle
rm -rf out/podcast
cp -r podcast out/podcast
node -e "
const fs=require('fs');
const m='out/manifest.webmanifest';
if(fs.existsSync(m)){const j=JSON.parse(fs.readFileSync(m,'utf8'));j.id='/';j.start_url='/';j.scope='/';fs.writeFileSync(m,JSON.stringify(j,null,2));}
"
LEFT=$(grep -rl '/kalimni/' out --include='*.html' --include='*.css' --include='*.webmanifest' 2>/dev/null | wc -l || true)
echo "pages build ready: $(find out -type f | wc -l) files, $LEFT files still mention /kalimni/"
