import type { NextConfig } from 'next';

// Two builds from one source:
//  - site  : basePath /kalimni, served by GitHub Pages from the repo root
//  - app   : basePath '', bundled inside the Capacitor app (served from https://localhost/)
const isApp = process.env.KALIMNI_APP === '1';

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  basePath: isApp ? '' : '/kalimni',
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_KALIMNI_BASE: isApp ? '' : '/kalimni',
    NEXT_PUBLIC_KALIMNI_APP: isApp ? '1' : '0',
  },
};

export default nextConfig;
