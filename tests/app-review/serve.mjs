// Local harness for reviewing the app bundle the way the WebView sees it.
// Serves out-app over http with a KalimniNative shim (the native bridge the APK provides) and
// with the media folders served from the repo, so the PDF viewer and the audio buttons can be
// exercised without a phone.
//   node tests/app-review/serve.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const appDir = path.join(repo, 'out-app');
const port = Number(process.argv[2] || 8099);

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8',
};

// the native bridge, as MainActivity exposes it
const shim = `<script>
window.__REVIEW = {log: [], audio: [], pdf: []};
window.KalimniNative = {
  log: function (m) { window.__REVIEW.log.push(String(m)); },
  loadProfile: function () { return ''; },
  saveProfile: function () {},
  openExternal: function (u) { window.__REVIEW.external = u; },
  mediaBase: function () { return 'http://127.0.0.1:${port}/media/'; },
  mediaReady: function () { return true; },
  mediaState: function () { return JSON.stringify({core: true, audio: true, started: true, pct: 100}); },
  ensureAudio: function () {},
  uiReady: function () {},
  setReminder: function () {}, setDark: function () {},
  saveFile: function () { return true; }, openOldApp: function () {}
};
window.Capacitor = {
  isNativePlatform: function () { return true; },
  convertFileSrc: function (u) { return u; },
  Plugins: { Filesystem: {
    readdir: function () { return Promise.resolve({files: []}); },
    mkdir: function () { return Promise.resolve(); },
    writeFile: function () { return Promise.resolve(); },
    getUri: function (o) { return Promise.resolve({uri: 'file://' + o.path}); },
    deleteFile: function () { return Promise.resolve(); },
    downloadFile: function () { return Promise.resolve({path: 'x'}); }
  }}
};
</script>`;

// an old engine: the ES2024/ES2022 APIs the owner's WebView does not have, removed before
// anything runs. The app's own polyfills have to put them back.
const oldEngine = `<script>
try { delete Promise.withResolvers; } catch (e) { Promise.withResolvers = undefined; }
try { delete window.structuredClone; } catch (e) { window.structuredClone = undefined; }
try { delete Array.prototype.at; } catch (e) {}
try { delete String.prototype.at; } catch (e) {}
try { delete Object.hasOwn; } catch (e) {}
window.__REVIEW_OLD_ENGINE = true;
</script>`;

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:' + port);
  let file;
  if (url.pathname.startsWith('/media/audio/')) file = path.join(repo, 'audio', path.basename(url.pathname));
  else if (url.pathname.startsWith('/media/pdf/')) file = path.join(repo, 'public/pdf', path.basename(url.pathname));
  else if (url.pathname.startsWith('/media/')) file = path.join(repo, 'public/pdf', path.basename(url.pathname));
  else {
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    file = path.join(appDir, rel);
  }
  if (!file.startsWith(repo)) { res.writeHead(403).end('no'); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end('missing ' + url.pathname); return; }
  const ext = path.extname(file).toLowerCase();
  let body = fs.readFileSync(file);
  if (ext === '.html') {
    let html = body.toString('utf8');
    const inject = (url.searchParams.get('old') === '1' ? oldEngine : '') + shim;
    html = html.replace(/<head>/i, '<head>' + inject);
    body = Buffer.from(html, 'utf8');
  }
  res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(body);
});

server.listen(port, '127.0.0.1', () => console.log('review server on http://127.0.0.1:' + port + '/ (out-app)'));
