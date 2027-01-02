import type { NextConfig } from 'next';
import fs from 'node:fs';
import path from 'node:path';

// One source of truth for the app version: android/app/build.gradle reads the same file, so the
// APK's versionCode and the version.json the site publishes can never drift apart.
const appVersion = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'app-version.json'), 'utf8'));
  } catch {
    return { versionCode: 0, versionName: '0.0.0' };
  }
})();

// Two builds from one source:
//  - site  : basePath /kalimni, served by GitHub Pages from the repo root
//  - app   : basePath '', bundled inside the Capacitor app (served from https://localhost/)
const isApp = process.env.KALIMNI_APP === '1';
// A third mode: the same site served from a domain root (Cloudflare Pages at kalimni.pages.dev),
// where the base path is '' instead of '/kalimni'.
const isRoot = process.env.KALIMNI_ROOT === '1';
// A preview build can live under a sub-path (e.g. /kalimni/preview-mascot) so it
// can be looked at on the live host without touching the real site.
const previewBase = process.env.KALIMNI_BASE_PATH;

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  basePath: isApp || isRoot ? '' : (previewBase || '/kalimni'),
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_KALIMNI_BASE: isApp || isRoot ? '' : (previewBase || '/kalimni'),
    NEXT_PUBLIC_KALIMNI_APP: isApp ? '1' : '0',
    NEXT_PUBLIC_KALIMNI_VERSION_CODE: String(appVersion.versionCode),
    NEXT_PUBLIC_KALIMNI_VERSION_NAME: String(appVersion.versionName),
  },
};

export default nextConfig;
