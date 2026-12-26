// Native helpers for the Capacitor app build. On the web everything here
// degrades to plain browser behaviour, so the site is unaffected.

// ---- limits: change here only -------------------------------------------
// The owner has not settled whether "3 offline" means per day or at the same
// time. Both counters live here so the answer is a one-line change.
export const OFFLINE = {
  perDay: 3,     // downloads allowed in one day
  stored: 3,     // items kept offline at the same time
  // Settled: the limit is "three kept at the same time". Deleting one gives the slot back,
  // so the number the learner sees always matches the files in offline/.
  dayCounts: false,
  capCounts: true,
};
// -------------------------------------------------------------------------

const BASE_PATH = process.env.NEXT_PUBLIC_KALIMNI_BASE ?? '/kalimni';

export const cap = (): any => (typeof window === 'undefined' ? null : (window as any).Capacitor || null);
export const isNative = (): boolean => {
  const c = cap();
  return !!(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform());
};
export const plugin = (name: string): any => {
  const c = cap();
  return c && c.Plugins ? c.Plugins[name] : null;
};
export const fileSrc = (uri: string): string => {
  const c = cap();
  return c && typeof c.convertFileSrc === 'function' ? c.convertFileSrc(uri) : uri;
};

export type OfflineItem = { id: string; kind: 'pdf' | 'video'; title: string; uri: string; at: number; bytes?: number };
type OfflineState = { items: OfflineItem[]; day: string; count: number };

const KEY = 'kalimni:offline';
const today = (): string => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
export const readOffline = (): OfflineState => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const st: OfflineState = { items: Array.isArray(raw.items) ? raw.items : [], day: raw.day || '', count: Number(raw.count) || 0 };
    if (st.day !== today()) { st.day = today(); st.count = 0; }
    return st;
  } catch {
    return { items: [], day: today(), count: 0 };
  }
};
const writeOffline = (st: OfflineState) => localStorage.setItem(KEY, JSON.stringify(st));

// The counter has one source of truth: the files actually sitting in offline/ on the device.
// localStorage can lag (a download that finished while the app was killed, a day rollover), so
// every surface reads offlineFiles, refreshed by readdir, instead of a separate running total.
let offlineFiles: number | null = null;
let offlineVersion = 0;
const offlineListeners = new Set<() => void>();
export const offlineSnapshot = (): number => offlineVersion;
export const subscribeOffline = (fn: () => void): (() => void) => {
  offlineListeners.add(fn);
  return () => { offlineListeners.delete(fn); };
};
const notifyOffline = () => { offlineVersion++; offlineListeners.forEach((fn) => { try { fn(); } catch {} }); };

export async function refreshOffline(): Promise<number> {
  const st = readOffline();
  const fs = plugin('Filesystem');
  if (!fs || !isNative()) {
    offlineFiles = st.items.length;
    notifyOffline();
    return offlineFiles;
  }
  try {
    const res: any = await fs.readdir({ path: 'offline', directory: 'DATA' });
    const names: string[] = ((res && res.files) || [])
      .map((f: any) => (typeof f === 'string' ? f : f && f.name))
      .filter((n: any) => typeof n === 'string' && /\.(pdf|mp4)$/i.test(n));
    // drop list rows whose file is gone (uninstalled/replaced storage), keep the rest
    const onDisk = new Set(names);
    const kept = st.items.filter((it) => onDisk.has((it.uri.split('/offline/')[1] || '')));
    if (kept.length !== st.items.length) writeOffline({ ...st, items: kept });
    // and clear files no row points at: builds before this one left them behind, and they
    // kept counting against the cap
    const keepNames = new Set(kept.map((it) => it.uri.split('/offline/')[1] || ''));
    // only when there are more files than the cap: that way a file a download is writing right
    // now (no row yet) is never mistaken for an orphan
    if (names.length > OFFLINE.stored) {
      for (const name of names) {
        if (keepNames.has(name)) continue;
        try { await fs.deleteFile({ path: 'offline/' + name, directory: 'DATA' }); } catch {}
      }
    }
    offlineFiles = kept.length;
  } catch {
    offlineFiles = st.items.length;
  }
  notifyOffline();
  return offlineFiles;
}

export const offlineLeft = (): number => {
  const st = readOffline();
  const used = offlineFiles === null ? st.items.length : offlineFiles;
  const byDay = OFFLINE.dayCounts ? Math.max(0, OFFLINE.perDay - st.count) : Infinity;
  const byCap = OFFLINE.capCounts ? Math.max(0, OFFLINE.stored - used) : Infinity;
  return Math.min(byDay, byCap);
};
export const offlineUsed = (): number => (offlineFiles === null ? readOffline().items.length : offlineFiles);
export const offlineFind = (id: string): OfflineItem | undefined => readOffline().items.find((x) => x.id === id);

const slug = (s: string): string => s.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 60);

async function ensureDir(path: string) {
  const fs = plugin('Filesystem');
  try { await fs.mkdir({ path, directory: 'DATA', recursive: true }); } catch {}
}

async function saveBytes(name: string, base64: string) {
  const fs = plugin('Filesystem');
  await ensureDir('offline');
  const path = 'offline/' + name;
  await fs.writeFile({ path, data: base64, directory: 'DATA', recursive: true });
  const { uri } = await fs.getUri({ path, directory: 'DATA' });
  return uri as string;
}

const toBase64 = (buf: ArrayBuffer): string => {
  const bytes = new Uint8Array(buf);
  let out = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) out += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)) as any);
  return btoa(out);
};

export const httpMessage = (status: number): string =>
  status === 404 ? 'الملف مش موجود (404)'
  : status === 403 ? 'ما عندناش صلاحية للملف (403)'
  : status >= 500 ? 'السيرفر مشغول توا (' + status + ') — جرّب بعد شوي'
  : 'خطأ في التحميل (' + status + ')';

// A row dropped from the list has to take its file with it: the count the learner sees comes
// from the files on disk (readdir), so an orphan file kept the slot taken forever.
async function deleteOfflineFile(item: OfflineItem): Promise<void> {
  const fs = plugin('Filesystem');
  if (!fs || !isNative()) return;
  const rel = item.uri.split('/offline/')[1];
  if (rel) { try { await fs.deleteFile({ path: 'offline/' + rel, directory: 'DATA' }); } catch {} }
}

/** Keep at most OFFLINE.stored rows, deleting the files of the ones that fall off. */
async function trimToCap(items: OfflineItem[]): Promise<OfflineItem[]> {
  const kept = items.slice(0, OFFLINE.stored);
  for (const dropped of items.slice(OFFLINE.stored)) await deleteOfflineFile(dropped);
  return kept;
}

export async function savePdfOffline(url: string, id: string, title: string): Promise<OfflineItem> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(httpMessage(res.status));
  const b64 = toBase64(await res.arrayBuffer());
  const uri = await saveBytes(slug(id) + '.pdf', b64);
  const st = readOffline();
  const item: OfflineItem = { id: 'pdf:' + id, kind: 'pdf', title, uri, at: Date.now() };
  const items = st.items.filter((x) => x.id !== item.id);
  items.unshift(item);
  writeOffline({ items: await trimToCap(items), day: today(), count: st.count + 1 });
  await refreshOffline();
  return item;
}

export async function saveVideoOffline(url: string, id: string, title: string): Promise<OfflineItem> {
  const fs = plugin('Filesystem');
  await ensureDir('offline');
  const path = 'offline/' + slug(id) + '.mp4';
  const res = await fs.downloadFile({ url, path, directory: 'DATA', progress: true });
  if (res && res.path) {
    const { uri } = await fs.getUri({ path, directory: 'DATA' });
    const st = readOffline();
    const item: OfflineItem = { id: 'video:' + id, kind: 'video', title, uri, at: Date.now() };
    const items = st.items.filter((x) => x.id !== item.id);
    items.unshift(item);
    writeOffline({ items: await trimToCap(items), day: today(), count: st.count + 1 });
    await refreshOffline();
    return item;
  }
  throw new Error('download failed');
}

export async function removeOffline(id: string): Promise<void> {
  const st = readOffline();
  const item = st.items.find((x) => x.id === id);
  if (item) {
    const fs = plugin('Filesystem');
    const rel = item.uri.split('/offline/')[1];
    if (rel) { try { await fs.deleteFile({ path: 'offline/' + rel, directory: 'DATA' }); } catch {} }
  }
  writeOffline({ ...st, items: st.items.filter((x) => x.id !== id) });
  await refreshOffline();
}

// External links leave the app cleanly; unknown schemes are ignored instead of crashing the activity.
// The profile mirror in filesDir: localStorage is what an app update can empty.
export const nativeLoadProfile = (): string => {
  try { const n: any = (window as any).KalimniNative; return n && n.loadProfile ? (n.loadProfile() || '') : ''; } catch { return ''; }
};
export const nativeSaveProfile = (json: string): void => {
  try { const n: any = (window as any).KalimniNative; if (n && n.saveProfile) n.saveProfile(json); } catch {}
};

export function installLinkHandler(): void {
  if (typeof document === 'undefined' || (window as any).__kalimniLinks) return;
  (window as any).__kalimniLinks = true;
  document.addEventListener('click', (ev) => {
    const a = (ev.target as HTMLElement | null)?.closest?.('a') as HTMLAnchorElement | null;
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#')) return;
    const external = /^(https?:)?\/\//i.test(href) || /^(mailto|tel|sms):/i.test(href);
    if (!external) return;
    try {
      const u = new URL(href, location.href);
      if (u.host === location.host) return;
      ev.preventDefault();
      const n: any = (window as any).KalimniNative;
      if (isNative() && n && n.openExternal) { n.openExternal(u.href); return; }
      const c = cap();
      if (c && typeof c.isNativePlatform === 'function' && c.isNativePlatform()) window.open(u.href, '_system');
      else window.open(u.href, '_blank', 'noopener');
    } catch { ev.preventDefault(); }
  }, true);
}


// Media (audio + PDFs) is shipped in media.zip and unpacked to the app's files dir on first
// launch, so the local server never has to serve 5000+ assets. One place builds every path.
export function mediaUrl(kind: 'audio' | 'pdf', name: string): string {
  const n: any = (window as any).KalimniNative;
  if (isNative() && n && typeof n.mediaBase === 'function') {
    try {
      const base = n.mediaBase();
      if (base) return fileSrc(base + kind + '/' + name);
    } catch {}
  }
  return BASE_PATH + '/' + kind + '/' + name;
}
export function mediaReady(): boolean {
  const n: any = (window as any).KalimniNative;
  if (!isNative() || !n || typeof n.mediaReady !== 'function') return true;
  try { return !!n.mediaReady(); } catch { return true; }
}

// The PDFs unpack before the app opens; the audio unpacks in the background after the first
// paint. The app polls this so it can show "تجهيز الصوت 47%" while that happens.
export type MediaPrep = { core: boolean; audio: boolean; started: boolean; pct: number };
export function mediaPrep(): MediaPrep {
  const n: any = (window as any).KalimniNative;
  if (!isNative() || !n || typeof n.mediaState !== 'function') return { core: true, audio: true, started: false, pct: 100 };
  try {
    const s = JSON.parse(n.mediaState());
    return { core: !!s.core, audio: !!s.audio, started: !!s.started, pct: Math.max(0, Math.min(100, Number(s.pct) || 0)) };
  } catch {
    return { core: true, audio: true, started: false, pct: 100 };
  }
}
// The audio unpack starts the first time a sound is played, never during boot.
export function ensureAudio(): void {
  const n: any = (window as any).KalimniNative;
  if (!n || typeof n.ensureAudio !== 'function') return;
  try { n.ensureAudio(); } catch {}
}
// Tells the native launch screen that the first frame is on screen.
export function notifyUiReady(): void {
  const n: any = (window as any).KalimniNative;
  if (!n || typeof n.uiReady !== 'function') return;
  try { n.uiReady(); } catch {}
}
