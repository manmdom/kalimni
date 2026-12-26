// Data modules that are not needed for the first paint. They are pulled in as
// separate chunks shortly after the app is interactive, so the boot bundle
// stays small and the app still opens with everything available offline.
// The exports are live bindings: when a chunk lands, importers see the new value.
import type { ProductionItem } from './production';

export let patterns: any[] = [];
export let lessonContent: Record<string, any> = {};
export let words: any[] = [];
export let vocabWords: any[] = [];
export let dataLoaded = false;
export let lessonProduction: Record<string, ProductionItem[]> = {};
/** True only after every retry failed: the screens show a retry instead of an endless skeleton. */
export let dataError = false;

let started: Promise<void> | null = null;

const ATTEMPTS = 3;

async function loadWithRetry(): Promise<void> {
  dataError = false;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      const [p, pr, ls, vb] = await Promise.all([
        import('./patterns'), import('./production'), import('./lessons'), import('./vocabulary'),
      ]);
      patterns = (p as any).patterns || [];
      lessonProduction = (pr as any).lessonProduction || {};
      lessonContent = (ls as any).lessonContent || {};
      words = (vb as any).words || [];
      vocabWords = words.map((w: any, i: number) => ({
        id: 'w-' + i, english: w.en, arabic: w.ar, example: w.example, exampleArabic: w.exAr, level: w.level,
      }));
      dataLoaded = true;
      dataError = false;
      return;
    } catch (error) {
      // a chunk that failed once (weak signal, a half-finished deploy) usually lands on a retry
      if (attempt === ATTEMPTS) { dataError = true; throw error; }
      await new Promise((resolve) => setTimeout(resolve, attempt * 700));
    }
  }
}

export function loadData(): Promise<void> {
  if (started) return started;
  started = loadWithRetry().catch(() => { started = null; });
  return started;
}

/** A failed load must be recoverable without reloading the whole app. */
export function retryLoadData(): Promise<void> {
  started = null;
  return loadData();
}

export function isDataReady(): boolean {
  return patterns.length > 0;
}
