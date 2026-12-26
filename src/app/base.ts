// Base path and app mode come from the build. The site build keeps /kalimni
// (GitHub Pages serves the repo root); the Capacitor app build uses '' because
// the WebView serves the bundle from https://localhost/.
export const BASE = process.env.NEXT_PUBLIC_KALIMNI_BASE ?? '/kalimni';
export const IS_APP = process.env.NEXT_PUBLIC_KALIMNI_APP === '1';

// The live site. The app bundle ships without the podcast episodes (183 episodes, ~450 MB), so
// anything the app does not carry is loaded from here by its absolute URL.
export const SITE_ORIGIN = (process.env.NEXT_PUBLIC_KALIMNI_SITE_URL || 'https://kalimni.pages.dev').replace(/\/+$/, '');

/** Absolute URL for a file the app does not bundle; on the web the relative path stays as it was. */
export const mediaHref = (file: string): string =>
  (IS_APP ? SITE_ORIGIN : BASE) + '/' + String(file).replace(/^\/+/, '');
