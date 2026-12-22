// Builds the bundle that goes inside the Capacitor app (out-app/).
// The site build (scripts/sync-export.sh) is untouched: it keeps basePath /kalimni.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? walk(path.join(d, e.name)) : 1), 0);
const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
const dest = path.join(root, 'out-app');

console.log('building the app export (basePath "") ...');
execSync('npx next build', { cwd: root, stdio: 'inherit', env: { ...process.env, KALIMNI_APP: '1' } });
// the same inline-script gate as the site build: a broken boot script must not ship in the app either
execSync('node scripts/check-inline-scripts.mjs', { cwd: root, stdio: 'inherit' });

if (!fs.existsSync(path.join(out, 'index.html'))) throw new Error('out/index.html missing');
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(out, dest, { recursive: true });

// audio lives at the repo root (Pages serves it from /kalimni/audio/); the app needs its own copy
const audioSrc = path.join(root, 'audio');
if (fs.existsSync(audioSrc)) fs.cpSync(audioSrc, path.join(dest, 'audio'), { recursive: true });

// no service worker inside the app: everything is already on disk
fs.rmSync(path.join(dest, 'sw.js'), { force: true });

// audio + PDFs ship as two zips: the PDFs unpack first (fast, gives the launch screen a
// real percentage) and the audio unpacks in the background once the app has painted, so the
// first screen is never blocked by 5700 files. The Capacitor local server stalls on that many
// assets, so only the shell stays in assets/public.
fs.rmSync(path.join(root, 'media.zip'), { force: true });
const mediaGroups = [
  { zip: 'media-pdf.zip', dir: 'pdf', key: 'pdf' },
  { zip: 'media-audio.zip', dir: 'audio', key: 'audio' },
];
const manifest = {};
for (const g of mediaGroups) {
  const zipPath = path.join(root, g.zip);
  fs.rmSync(zipPath, { force: true });
  const src = path.join(dest, g.dir);
  if (!fs.existsSync(src)) continue;
  const count = walk(src);
  manifest[g.key] = count;
  execSync(`zip -r -q -X -0 '${zipPath}' '${g.dir}'`, { cwd: dest, stdio: 'inherit' });
  fs.rmSync(src, { recursive: true, force: true });
  console.log(g.zip + ':', (fs.statSync(zipPath).size / 1048576).toFixed(1), 'MB,', count, 'files');
}
fs.writeFileSync(path.join(dest, 'media-manifest.json'), JSON.stringify(manifest));

// fonts are referenced absolutely from the css; in the app the bundle is the root
const cssDir = path.join(dest, '_next', 'static', 'css');
for (const f of fs.readdirSync(cssDir)) {
  if (!f.endsWith('.css')) continue;
  const p = path.join(cssDir, f);
  const before = fs.readFileSync(p, 'utf8');
  const after = before.split('/kalimni/fonts').join('/fonts');
  if (after !== before) fs.writeFileSync(p, after);
}

console.log('out-app ready:', walk(dest), 'files,', (size(dest) / 1048576).toFixed(1), 'MB');
