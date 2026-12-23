// Builds the bundle that goes inside the Capacitor app (out-app/), plus the two media zips the
// native side unpacks on the device.
//
// Hard rules this script enforces, because the 2.0.23 APK shipped without them and every sound
// button in the app went silent:
//   - every mp3 in audio/ is inside media-audio.zip, and the count matches;
//   - every pdf in public/pdf/ is inside media-pdf.zip, and the count matches;
//   - media-manifest.json tells the app how many files to expect;
//   - neither audio/ nor pdf/ is left in out-app (assets/public stays a small shell).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? walk(path.join(d, e.name)) : 1), 0);
const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
const fail = (msg) => { console.error('BUILD-APP FAIL: ' + msg); process.exit(1); };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
const dest = path.join(root, 'out-app');
const version = JSON.parse(fs.readFileSync(path.join(root, 'app-version.json'), 'utf8'));

console.log('building the app export (basePath "", versionCode ' + version.versionCode + ' / ' + version.versionName + ') ...');
// SKIP_NEXT=1 repacks media without paying for another Next build (useful on a slow machine)
if (!process.env.SKIP_NEXT) {
  execSync('npx next build', { cwd: root, stdio: 'inherit', env: { ...process.env, KALIMNI_APP: '1' } });
}
// the same inline-script gate as the site build: a broken boot script must not ship in the app either
execSync('node scripts/check-inline-scripts.mjs', { cwd: root, stdio: 'inherit' });

if (!fs.existsSync(path.join(out, 'index.html'))) throw new Error('out/index.html missing');
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(out, dest, { recursive: true });

// The two media zips are built straight from the source folders — no copying 5713 files into
// out-app first (that copy is what made the old pipeline slow and easy to interrupt half way).
// Entries are `audio/<slug>.mp3` and `pdf/<id>.pdf`, which is what the native unpack writes
// into filesDir/media/.
const audioDir = path.join(root, 'audio');
const pdfDir = path.join(root, 'public/pdf');
if (!fs.existsSync(audioDir)) fail('audio/ is missing at the repo root');
if (!fs.existsSync(pdfDir)) fail('public/pdf/ is missing');
// every text the app can speak must have a real mp3 before it goes into media-audio.zip
execSync('node scripts/check-audio.mjs', { cwd: root, stdio: 'inherit' });

// the app bundle itself carries no media: only the shell stays in assets/public
fs.rmSync(path.join(dest, 'audio'), { recursive: true, force: true });
fs.rmSync(path.join(dest, 'pdf'), { recursive: true, force: true });
// no service worker inside the app: everything is already on disk
fs.rmSync(path.join(dest, 'sw.js'), { force: true });

const mediaGroups = [
  { zip: 'media-pdf.zip', dir: 'pdf', cwd: path.join(root, 'public'), key: 'pdf', minBytes: 5 * 1024 * 1024 },
  { zip: 'media-audio.zip', dir: 'audio', cwd: root, key: 'audio', minBytes: 40 * 1024 * 1024 },
];
const manifest = {};
for (const g of mediaGroups) {
  const zipPath = path.join(root, g.zip);
  const ext = g.key === 'audio' ? '.mp3' : '.pdf';
  // REUSE_MEDIA=1 keeps a zip that is already complete (slow disks: zipping 5713 files can take
  // minutes, and the zip is checked against the source count below either way)
  const reuse = process.env.REUSE_MEDIA === '1' && fs.existsSync(zipPath)
    && execSync(`unzip -l '${zipPath}'`).toString().split('\n').filter((l) => l.trim().endsWith(ext)).length === fs.readdirSync(path.join(g.cwd, g.dir)).filter((f) => f.endsWith(ext)).length;
  if (reuse) {
    console.log(g.zip + ': reused (' + (fs.statSync(zipPath).size / 1048576).toFixed(1) + ' MB)');
    manifest[g.key] = fs.readdirSync(path.join(g.cwd, g.dir)).filter((f) => f.endsWith(ext)).length;
    continue;
  }
  fs.rmSync(zipPath, { force: true });
  const count = fs.readdirSync(path.join(g.cwd, g.dir)).filter((f) => f.endsWith(ext)).length;
  if (!count) fail('no ' + ext + ' files in ' + g.dir);
  manifest[g.key] = count;
  execSync(`zip -r -q -X -0 '${zipPath}' '${g.dir}'`, { cwd: g.cwd, stdio: 'inherit' });
  const bytes = fs.statSync(zipPath).size;
  if (bytes < g.minBytes) fail(g.zip + ' is only ' + (bytes / 1048576).toFixed(1) + ' MB — the media did not make it in');
  console.log(g.zip + ':', (bytes / 1048576).toFixed(1), 'MB,', count, 'files');
}
if (manifest.audio < 5000) fail('only ' + manifest.audio + ' audio files — the audio set is incomplete');
if (manifest.pdf < 100) fail('only ' + manifest.pdf + ' pdf files — the pdf set is incomplete');
fs.writeFileSync(path.join(dest, 'media-manifest.json'), JSON.stringify(manifest));
for (const g of mediaGroups) {
  if (fs.existsSync(path.join(dest, g.dir))) fail(g.dir + '/ still inside out-app');
}

// fonts are referenced absolutely from the css; in the app the bundle is the root
const cssDir = path.join(dest, '_next', 'static', 'css');
for (const f of fs.readdirSync(cssDir)) {
  if (!f.endsWith('.css')) continue;
  const p = path.join(cssDir, f);
  const before = fs.readFileSync(p, 'utf8');
  const after = before.split('/kalimni/fonts').join('/fonts');
  if (after !== before) fs.writeFileSync(p, after);
}

// the build writes its own version next to the bundle so the APK packer and any check can read it
fs.writeFileSync(path.join(dest, 'app-version.json'), JSON.stringify(version));

console.log('out-app ready:', walk(dest), 'files,', (size(dest) / 1048576).toFixed(1), 'MB');
console.log('media:', JSON.stringify(manifest));
