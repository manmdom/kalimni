// Builds the bundle that goes inside the Capacitor app (out-app/).
// The site build (scripts/sync-export.sh) is untouched: it keeps basePath /kalimni.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
const dest = path.join(root, 'out-app');

console.log('building the app export (basePath "") ...');
execSync('npx next build', { cwd: root, stdio: 'inherit', env: { ...process.env, KALIMNI_APP: '1' } });

if (!fs.existsSync(path.join(out, 'index.html'))) throw new Error('out/index.html missing');
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(out, dest, { recursive: true });

// audio lives at the repo root (Pages serves it from /kalimni/audio/); the app needs its own copy
const audioSrc = path.join(root, 'audio');
if (fs.existsSync(audioSrc)) fs.cpSync(audioSrc, path.join(dest, 'audio'), { recursive: true });

// no service worker inside the app: everything is already on disk
fs.rmSync(path.join(dest, 'sw.js'), { force: true });

// audio + PDFs ship as one media.zip that the app unpacks on first launch: the Capacitor
// local server stalls when it has to serve thousands of files, so only the shell stays in assets.
const mediaZip = path.join(root, 'media.zip');
fs.rmSync(mediaZip, { force: true });
const mediaDirs = ['audio', 'pdf'].filter((d) => fs.existsSync(path.join(dest, d)));
if (mediaDirs.length) {
  const zipArgs = mediaDirs.map((d) => `'${d}'`).join(' ');
  execSync(`zip -r -q -X -0 '${mediaZip}' ${zipArgs}`, { cwd: dest, stdio: 'inherit' });
  for (const d of mediaDirs) fs.rmSync(path.join(dest, d), { recursive: true, force: true });
  console.log('media.zip:', (fs.statSync(mediaZip).size / 1048576).toFixed(1), 'MB');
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

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? walk(path.join(d, e.name)) : 1), 0);
const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log('out-app ready:', walk(dest), 'files,', (size(dest) / 1048576).toFixed(1), 'MB');
