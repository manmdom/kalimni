import type { NextConfig } from 'next';

// Two builds from one source:
//  - site  : basePath /kalimni, served by GitHub Pages from the repo root
//  - app   : basePath '', bundled inside the Capacitor app (served from https://localhost/)
const isApp = process.env.KALIMNI_APP === '1';
// A preview build can live under a sub-path (e.g. /kalimni/preview-mascot) so it
// can be looked at on the live host without touching the real site.
const previewBase = process.env.KALIMNI_BASE_PATH;

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  basePath: isApp ? '' : (previewBase || '/kalimni'),
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_KALIMNI_BASE: isApp ? '' : (previewBase || '/kalimni'),
    NEXT_PUBLIC_KALIMNI_APP: isApp ? '1' : '0',
  },
};

export default nextConfig;
