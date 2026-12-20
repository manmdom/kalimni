#!/usr/bin/env bash
# The repo root is what GitHub Pages serves (/kalimni/). This copies the static
# export from out/ over the root copies so the live site matches src/.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
rm -rf _next 404 404.html index.html index.txt manifest.webmanifest sw.js icons splash
cp -r out/. .
rm -rf out
echo "export synced to repo root - review with: git status"
