// Upgrade test: old build + its service worker + old progress, then swap to the new build on the same origin.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const PORT = 8833;
const BASE = `http://127.0.0.1:${PORT}/kalimni/`;
const issues = [];
const notes = [];
const add = (k, w, d) => issues.push({ k, w, d: String(d).slice(0, 240) });

// ---------- stage the old build ----------
fs.rmSync('/tmp/upg', { recursive: true, force: true });
fs.mkdirSync('/tmp/upg/kalimni', { recursive: true });
execSync('git archive 511523a | tar -x -C /tmp/upg/kalimni', { cwd: '/tmp/kalimni-test', shell: '/bin/bash' });
const oldFiles = fs.readdirSync('/tmp/upg/kalimni').length;
if (!fs.existsSync('/tmp/upg/kalimni/index.html')) add('stage', 'old build', 'index.html missing');
notes.push('old build files staged: ' + oldFiles);

const srv = execSync(`cd /tmp/upg && nohup python3 -m http.server ${PORT} >/tmp/upg.log 2>&1 & sleep 1; echo started`);
await new Promise((r) => setTimeout(r, 1200));

const userDataDir = '/tmp/upg-profile';
fs.rmSync(userDataDir, { recursive: true, force: true });
let ctx = await chromium.launchPersistentContext(userDataDir, {
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
  viewport: { width: 1280, height: 950 },
  locale: 'ar',
});
let p = ctx.pages()[0] || (await ctx.newPage());
await p.goto(BASE, { waitUntil: 'networkidle' });
const swState = await p.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return 'no-sw';
  const reg = await navigator.serviceWorker.ready.catch(() => null);
  return reg ? 'ready:' + (reg.active && reg.active.scriptURL) : 'not-ready';
});
notes.push('old service worker: ' + swState);
if (!String(swState).startsWith('ready')) add('sw', 'old build', 'service worker did not become ready: ' + swState);

// old-style progress, exactly the shape the 30-lesson build wrote
const oldTitles = JSON.parse(fs.readFileSync('content/levels/a0.json', 'utf8')).lessons.slice(0, 5).map((l) => l.title);
await p.evaluate((titles) => {
  localStorage.setItem('kalimni', JSON.stringify({
    xp: 175, done: titles, name: 'محمد', streak: 4, level: 'A0',
    reviewDue: { hello: Date.now() + 86400000 },
    dailyMin: 16, lastDay: new Date().toISOString().slice(0, 10).replace(/-/g, '-'),
    goalMin: 20, levelDone: [], learned: ['hello', 'water', 'friend'],
    listenDone: ['0', '1', '2'], dailyDay: '2026-12-20',
  }));
}, oldTitles);
await p.reload({ waitUntil: 'networkidle' });
await p.waitForTimeout(500);
const xpBefore = await p.locator('.top-xp').innerText().catch(() => '');
notes.push('old install XP shown: ' + xpBefore.replace(/\n/g, ' '));
if (!xpBefore.includes('175')) add('upgrade', 'xp', 'old XP not shown before upgrade: ' + xpBefore);

// ---------- swap in the new build ----------
fs.rmSync('/tmp/upg/kalimni', { recursive: true, force: true });
fs.mkdirSync('/tmp/upg/kalimni', { recursive: true });
execSync('cp -r /tmp/kalimni-test/out/. /tmp/upg/kalimni/ && cp -r /tmp/kalimni-test/audio /tmp/upg/kalimni/audio', { shell: '/bin/bash' });
notes.push('new build swapped in');

// reload: the old SW serves its cache, then updates in the background
await p.reload({ waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
await p.reload({ waitUntil: 'networkidle' });
await p.waitForTimeout(2500);
const swAfter = await p.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? (reg.active ? 'active' : 'none') + '|' + (reg.waiting ? 'waiting' : 'no-waiting') : 'no-reg';
});
notes.push('service worker after upgrade: ' + swAfter);

const xpAfter = await p.locator('.top-xp').innerText().catch(() => '');
if (!xpAfter.includes('175')) add('upgrade', 'xp', 'XP lost after upgrade: ' + xpAfter);
notes.push('XP after upgrade: ' + xpAfter.replace(/\n/g, ' '));

// completed lessons survive and are still marked completed
await p.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await p.waitForTimeout(500);
const rows = p.locator('.catalog-level').first().locator('.lesson-row');
const completed = await p.locator('.catalog-level').first().locator('.lesson-row.completed').count();
if (completed !== 5) add('upgrade', 'progress', `expected 5 completed lessons after upgrade, found ${completed}`);
notes.push('completed lessons after upgrade: ' + completed + '/5');
const row6Class = await rows.nth(5).getAttribute('class');
notes.push('lesson 6 class after upgrade: ' + row6Class);

// new features load
await p.locator('.nav-link', { hasText: 'الأنماط' }).first().click();
await p.waitForTimeout(600);
const chips = await p.locator('.vocab-controls .chip').allInnerTexts();
const totalChip = chips[0] || '';
if (!totalChip.includes('120')) add('upgrade', 'patterns', 'patterns tab does not show 120: ' + totalChip);
notes.push('patterns chip after upgrade: ' + totalChip);

await p.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await p.waitForTimeout(300);
await rows.nth(0).click();
await p.waitForSelector('.lesson-modal', { timeout: 8000 });
const pdfHref = await p.locator('.lesson-modal a').first().getAttribute('href');
const pdfRes = await ctx.request.get(new URL(pdfHref, BASE).toString());
if (pdfRes.status() !== 200) add('upgrade', 'pdf', 'PDF after upgrade returned ' + pdfRes.status());
notes.push('pdf after upgrade: ' + pdfHref + ' -> ' + pdfRes.status());
const whyWrongVisible = await p.locator('.lesson-modal').innerText();
if (!whyWrongVisible.includes('تحميل الدرس PDF')) add('upgrade', 'lesson', 'new PDF link missing in lesson modal');
await p.screenshot({ path: '/tmp/review/upgrade-lesson.png' });

await ctx.close();
await b_close();
function b_close() {}
console.log(JSON.stringify({ issues, notes }, null, 2));
