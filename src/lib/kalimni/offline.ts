// src/lib/kalimni/offline.ts
// One place that decides what the learner sees when the connection drops while
// something that needs the network is opened: a spoken line that has no stored
// file, a video, a PDF that is not downloaded yet. Files the service worker
// already stored keep working and never trigger any of this.

export type OfflineKind = 'audio' | 'video' | 'pdf' | 'photo' | 'ai';

export const OFFLINE_TEXT: Record<OfflineKind, string> = {
  audio: 'الصوت واقف حاليًا لأن النت مقطوع — أول ما يرجع يتفتح طول.',
  video: 'الفيديو واقف حاليًا لأن النت مقطوع — أول ما يرجع يتفتح طول.',
  pdf: 'تحميل الـPDF واقف حاليًا لأن النت مقطوع — أول ما يرجع يتحمّل طول.',
  photo: 'الصورة ما جاتش لأن النت مقطوع — أول ما يرجع تبان طول.',
  ai: 'الأداة هذه تحتاج نت — أول ما يرجع تخدم طول.',
};

/** `navigator.onLine` is only a hint: it is true on a captive portal too. */
export function isOffline(): boolean {
  try {
    return typeof navigator !== 'undefined' && navigator.onLine === false;
  } catch {
    return false;
  }
}

/** Tell the app-wide banner to show, and what to say. */
export function announceOffline(kind: OfflineKind, text?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent('kalimni:offline', { detail: { kind, text: text || OFFLINE_TEXT[kind] } })
    );
  } catch {
    // Older WebViews: nothing to do, the caller still shows its inline note.
  }
}

/** Ask the banner to clear and everything that failed to try again. */
export function announceBackOnline(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent('kalimni:online'));
  } catch {
    // ignore
  }
}

/** True when the file is already stored on the device (service worker cache). */
export async function storedFile(url: string): Promise<boolean> {
  try {
    if (typeof caches === 'undefined') return false;
    const hit = await caches.match(url, { ignoreSearch: true });
    return !!hit;
  } catch {
    return false;
  }
}

/**
 * A download link that needs the network: stop it and explain when the file is
 * not stored and there is no connection. When it is stored, let it through.
 */
export function guardDownload(event: { preventDefault: () => void }, url: string): void {
  if (!isOffline()) return;
  event.preventDefault();
  storedFile(url).then((stored) => {
    if (stored) {
      try {
        window.location.href = url;
      } catch {
        announceOffline('pdf');
      }
      return;
    }
    announceOffline('pdf');
  });
}
