// Drives the app bundle in Chrome over CDP and saves a screenshot per screen.
// Run against the review server (tests/app-review/serve.mjs) so the native bridge shim is present.
//   node tests/app-review/shots.mjs http://127.0.0.1:8099/ /downloads
import fs from 'node:fs';

const base = process.argv[2] || 'http://127.0.0.1:8099/';
const outDir = process.argv[3] || '/downloads';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const targets = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = targets.find((t) => t.type === 'page');
if (!page) { console.error('no page target'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const events = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  else if (msg.method) events.push(msg);
});
await new Promise((r) => ws.addEventListener('open', r));
const send = (method, params = {}) => new Promise((resolve) => {
  const n = ++id;
  pending.set(n, resolve);
  ws.send(JSON.stringify({ id: n, method, params }));
});
const evalJs = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return r.result && r.result.result ? r.result.result.value : undefined;
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  const file = outDir + '/review-' + name + '.png';
  fs.writeFileSync(file, Buffer.from(r.result.data, 'base64'));
  console.log('shot: ' + file);
};

// click the smallest element whose text contains the label
const clickText = async (label) => evalJs(`(() => {
  const all = [...document.querySelectorAll('button,a,[role="button"],.nav-link,.lesson-row,.chip')];
  const hits = all.filter((e) => (e.textContent || '').includes(${JSON.stringify(label)}));
  if (!hits.length) return 'no match: ' + ${JSON.stringify(label)};
  hits.sort((a, b) => a.textContent.length - b.textContent.length);
  hits[0].click();
  return 'clicked: ' + hits[0].textContent.trim().slice(0, 40);
})()`);

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 900, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: base });
await sleep(6000);
console.log('title: ' + (await evalJs('document.title')));
await shot('01-first-run');

// onboarding gate
// React ignores a plain .value assignment: go through the native setter so onChange fires
await evalJs(`(() => {
  // the sidebar has a type=time input; the gate's field is a text input inside the card
  const i = document.querySelector('.modal input, .gate input, input[type="text"], input:not([type])');
  if (!i) return false;
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  set.call(i, 'محمد');
  i.dispatchEvent(new Event('input', {bubbles: true}));
  i.dispatchEvent(new Event('change', {bubbles: true}));
  return true;
})()`);
console.log(await clickText('يلا نبدو'));
await sleep(1800);
// second onboarding step: import the site's progress, or start fresh
console.log(await clickText('ابدأ من جديد'));
await sleep(2500);
await shot('02-dashboard');

console.log(await clickText('مسار التعلّم'));
await sleep(2000);
await shot('03-learn-path');

console.log(await clickText('الحروف: اسم وصوت'));
await sleep(2500);
await shot('04-lesson-sheet');

// the speaker buttons: does the clip the row asks for actually resolve?
const audio = await evalJs(`(async () => {
  const btns = [...document.querySelectorAll('button')].filter((b) => b.querySelector('svg') && (b.getAttribute('aria-label') || '').match(/صوت|سمع|play/i) || b.className.includes('audio'));
  if (!btns.length) return {found: 0};
  btns[0].click();
  await new Promise((r) => setTimeout(r, 1500));
  const el = window.__REVIEW && window.__REVIEW.audio;
  const entries = performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.mp3'));
  const last = entries[entries.length - 1];
  let status = null;
  if (last) { try { const res = await fetch(last.name, {method: 'GET'}); status = res.status; } catch (e) { status = 'fetch failed'; } }
  return {found: btns.length, requested: last ? last.name : null, status};
})()`);
console.log('audio probe: ' + JSON.stringify(audio));
await shot('05-audio-click');

// dark mode (the moon/sun button lives in the sidebar foot)
console.log('dark toggle: ' + await evalJs(`(() => { const b = document.querySelector('.sidebar-foot button'); if (!b) return 'none'; b.click(); return 'clicked ' + b.textContent.trim(); })()`));
await sleep(1200);
await shot('06-dark');
console.log('dark class: ' + await evalJs(`document.querySelector('.app') ? document.querySelector('.app').className : 'no app'`));
await evalJs(`(() => { const b = document.querySelector('.sidebar-foot button'); if (b) b.click(); return 1; })()`);
await sleep(800);

// homework + certificate screens
console.log(await clickText('الواجب'));
await sleep(1500);
await shot('07-homework');
console.log(await clickText('إنجازاتك'));
await sleep(1500);
await shot('08-achievements');
console.log(await clickText('الشهادة'));
await sleep(1500);
await shot('09-certificate');

// offline library
console.log(await clickText('المحمّل'));
await sleep(1200);
await shot('10-offline');

// PDF from the lesson (opens the viewer route)
console.log('nav labels: ' + JSON.stringify(await evalJs(`[...document.querySelectorAll('.nav-link,.sidebar nav button')].map((b) => b.textContent.trim())`)));
console.log(await clickText('الوضع الليلي'));
await sleep(1200);
await shot('06-dark');

// settings / certificate / homework reachable?
console.log(await clickText('الإعدادات'));
await sleep(1200);
await shot('07-settings');

const errors = events.filter((e) => e.method === 'Runtime.exceptionThrown').map((e) => e.params.exceptionDetails.text + ' ' + (e.params.exceptionDetails.exception && e.params.exceptionDetails.exception.description || ''));
console.log('page exceptions: ' + JSON.stringify(errors.slice(0, 5)));
ws.close();
