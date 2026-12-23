// Base path and app mode come from the build. The site build keeps /kalimni
// (GitHub Pages serves the repo root); the Capacitor app build uses '' because
// the WebView serves the bundle from https://localhost/.
export const BASE = process.env.NEXT_PUBLIC_KALIMNI_BASE ?? '/kalimni';
export const IS_APP = process.env.NEXT_PUBLIC_KALIMNI_APP === '1';
