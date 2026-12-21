// Data modules that are not needed for the first paint. They are pulled in as
// separate chunks shortly after the app is interactive, so the boot bundle
// stays small and the app still opens with everything available offline.
// The exports are live bindings: when a chunk lands, importers see the new value.
import type { ProductionItem } from './production';

export let patterns: any[] = [];
export let dataLoaded = false;
export let lessonProduction: Record<string, ProductionItem[]> = {};

let started: Promise<void> | null = null;

export function loadData(): Promise<void> {
  if (started) return started;
  started = Promise.all([import('./patterns'), import('./production')]).then(([p, pr]) => {
    patterns = (p as any).patterns || [];
    lessonProduction = (pr as any).lessonProduction || {};
    dataLoaded = true;
  }).catch(() => { started = null; });
  return started;
}

export function isDataReady(): boolean {
  return patterns.length > 0;
}
