// Checks a built APK before it is published. The 2.0.23 APK was signed, verified and shipped
// with 107 of 5713 audio files and without either media zip, so "apksigner verify" passing is
// not enough. Run by scripts/build-apk.sh; can also be pointed at a published file.
//   node scripts/verify-apk.mjs path/to/kalimni-2.0.24.apk
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apk = path.resolve(process.argv[2] || '');
if (!apk || !fs.existsSync(apk)) { console.error('VERIFY FAIL: no APK at ' + (apk || '(none)')); process.exit(1); }

const problems = [];
const ok = (msg) => console.log('  ok  ' + msg);
const bad = (msg) => { problems.push(msg); console.log('  FAIL ' + msg); };

const version = JSON.parse(fs.readFileSync(path.join(root, 'app-version.json'), 'utf8'));
const wantAudio = fs.readdirSync(path.join(root, 'audio')).filter((f) => f.endsWith('.mp3')).length;
const wantPdf = fs.readdirSync(path.join(root, 'public/pdf')).filter((f) => f.endsWith('.pdf')).length;

const listing = execSync(`unzip -l '${apk}'`, { maxBuffer: 64 * 1024 * 1024 }).toString();
const names = new Set(listing.split('\n').map((l) => l.trim().split(/\s+/).slice(3).join(' ')).filter(Boolean));

console.log('APK: ' + apk + ' (' + (fs.statSync(apk).size / 1048576).toFixed(1) + ' MB)');
console.log('expected: versionCode ' + version.versionCode + ' / ' + version.versionName + ', ' + wantAudio + ' audio, ' + wantPdf + ' pdf');

for (const need of ['assets/public/index.html', 'assets/public/media-manifest.json', 'assets/media-audio.zip', 'assets/media-pdf.zip']) {
  names.has(need) ? ok('inside the APK: ' + need) : bad('missing from the APK: ' + need);
}

// the app asks for media/audio/<slug>.mp3 and media/pdf/<id>.pdf after the native unpack
for (const n of names) {
  if (n.startsWith('assets/public/audio/') || n.startsWith('assets/public/pdf/')) {
    bad('stray unpacked media inside assets/public: ' + n);
    break;
  }
}

if (names.has('assets/media-audio.zip') && names.has('assets/media-pdf.zip')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'apkverify-'));
  execSync(`unzip -o -q '${apk}' assets/media-audio.zip assets/media-pdf.zip assets/public/media-manifest.json -d '${tmp}'`);
  const count = (zip) => execSync(`unzip -l '${path.join(tmp, zip)}'`).toString()
    .split('\n').map((l) => l.trim()).filter((l) => /^audio\/.*\.mp3$|^pdf\/.*\.pdf$/.test(l.split(/\s+/).slice(3).join(' '))).length;
  const audio = count('assets/media-audio.zip');
  const pdf = count('assets/media-pdf.zip');
  const manifest = JSON.parse(fs.readFileSync(path.join(tmp, 'assets/public/media-manifest.json'), 'utf8'));
  audio === wantAudio ? ok('media-audio.zip has ' + audio + ' mp3 files') : bad('media-audio.zip has ' + audio + ' mp3, expected ' + wantAudio);
  pdf === wantPdf ? ok('media-pdf.zip has ' + pdf + ' pdf files') : bad('media-pdf.zip has ' + pdf + ' pdf, expected ' + wantPdf);
  manifest.audio === audio && manifest.pdf === pdf
    ? ok('media-manifest.json agrees: ' + JSON.stringify(manifest))
    : bad('media-manifest.json says ' + JSON.stringify(manifest) + ', zips hold ' + audio + '/' + pdf);
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (problems.length) {
  console.error('VERIFY FAIL: ' + problems.length + ' problem(s)');
  process.exit(1);
}
console.log('VERIFY OK');
