// Writes out/version.json from app-version.json, so the site and the app can never disagree
// about which version is the newest. Runs after `next build` (site publish) — the file lands
// at https://manmdom.github.io/kalimni/version.json and the app checks it on launch/resume.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(fs.readFileSync(path.join(root, 'app-version.json'), 'utf8'));
const tag = 'v' + version.versionName;
const apk = `https://github.com/manmdom/kalimni/releases/download/${tag}/kalimni-${version.versionName}.apk`;

const out = path.join(root, 'out');
if (!fs.existsSync(out)) throw new Error('out/ missing — run the build first');

const body = {
  versionCode: Number(version.versionCode),
  versionName: String(version.versionName),
  apk,
  releasedAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify(body, null, 2) + '\n');
console.log('version.json:', JSON.stringify(body));
