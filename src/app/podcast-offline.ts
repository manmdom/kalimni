// Podcast episodes are the one kind of media the app does not ship: 183 episodes, about 450 MB,
// which would double the APK. So in the app an episode plays from the live site by its absolute
// URL, and «نزّل الحلقة» fetches that one episode into filesDir/podcast; every play after that
// reads the file from disk, so it keeps working with no connection.
//
// Kept apart from the offline list in appkit.ts on purpose: that list is capped at three
// PDFs/videos, and an episode must not take one of those slots.
import {mediaHref} from './base';
import {fileSrc, isNative, plugin} from './appkit';

const KEY = 'kalimni:podcast-files';

export type PodFile = { id: string; uri: string; at: number; bytes?: number };

const read = (): PodFile[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? (raw as PodFile[]) : [];
  } catch {
    return [];
  }
};
const write = (rows: PodFile[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows));
  } catch {}
};

export const podcastFiles = (): PodFile[] => read();
export const podcastSaved = (id: string): PodFile | undefined => read().find((r) => r.id === id);

/** A saved episode plays from the device; anything else returns '' and plays from the site. */
export const podcastLocalSrc = (id: string): string => {
  const row = podcastSaved(id);
  return row ? fileSrc(row.uri) : '';
};

const fileName = (id: string): string => id.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 60) + '.mp3';

/** Fetch one episode from the site into filesDir/podcast and remember where it landed. */
export async function downloadEpisode(id: string, file: string): Promise<PodFile> {
  const fs = plugin('Filesystem');
  if (!fs || !isNative()) throw new Error('not-native');
  try {
    await fs.mkdir({ path: 'podcast', directory: 'DATA', recursive: true });
  } catch {}
  const path = 'podcast/' + fileName(id);
  const res = await fs.downloadFile({ url: mediaHref(file), path, directory: 'DATA' });
  if (!res || !res.path) throw new Error('download failed');
  const { uri } = await fs.getUri({ path, directory: 'DATA' });
  let bytes = 0;
  try {
    const st = await fs.stat({ path, directory: 'DATA' });
    bytes = Number((st && st.size) || 0);
  } catch {}
  const row: PodFile = { id, uri: uri as string, at: Date.now(), bytes };
  write([row, ...read().filter((r) => r.id !== id)]);
  return row;
}

/** Drop a downloaded episode and its file. */
export async function removeEpisode(id: string): Promise<void> {
  const rows = read();
  const row = rows.find((r) => r.id === id);
  if (row) {
    const fs = plugin('Filesystem');
    const rel = row.uri.split('/podcast/')[1];
    if (fs && rel) {
      try {
        await fs.deleteFile({ path: 'podcast/' + rel, directory: 'DATA' });
      } catch {}
    }
  }
  write(rows.filter((r) => r.id !== id));
}
