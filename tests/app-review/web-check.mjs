// Checks the web side of the engagement work in a real browser (no native shim):
// the three onboarding steps, the streak's three days of grace, and the once-per-absence notice.
//   node tests/app-review/web-check.mjs http://127.0.0.1:8100/kalimni/
import fs from 'node:fs';

const base = process.argv[2] || 'http://127.0.0.1:8100/kalimni/';
const out = process.argv[3] || '/downloads';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const targets = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const pending = new Map(); const exceptions = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.text);
});
await new Promise((r) => ws.addEventListener('open', r));
const send = (method, params = {}) => new Promise((res) => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result && r.result.exceptionDetails) return 'ERR: ' + r.result.exceptionDetails.text;
  return r.result && r.result.result ? r.result.result.value : undefined;
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(out + '/web-' + name + '.png', Buffer.from(r.result.data, 'base64'));
};
const clickText = (label) => js(`(() => {
  const all=[...document.querySelectorAll('button,a,[role="button"],label')];
  const hits=all.filter(e=>(e.textContent||'').includes(${JSON.stringify(label)}));
  if(!hits.length) return 'no match';
  hits.sort((a,b)=>a.textContent.length-b.textContent.length);
  hits[0].click(); return 'clicked';
})()`);
const cardText = () => js(`(() => { const c=document.querySelector('.name-gate-card'); return c ? c.textContent.replace(/\\s+/g,' ').slice(0,120) : 'no gate'; })()`);

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 900, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: base });
await sleep(5000);

console.log('step0: ' + await cardText());
await shot('01-onboarding-name');

await js(`(() => { const i=document.querySelector('#gate-name'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,'محمد'); i.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
await sleep(300);
console.log('next: ' + await clickText('التالي'));
await sleep(1200);
console.log('step1: ' + await cardText());
await shot('02-onboarding-signature');

console.log('skip signature: ' + await clickText('فوته'));
await sleep(1200);
console.log('step2: ' + await cardText());
await shot('03-onboarding-reminder');

console.log('finish: ' + await clickText('بلا تذكير'));
await sleep(2500);
await shot('04-dashboard');
console.log('gate gone: ' + await js(`!document.querySelector('.name-gate')`));

// streak: five days running, last activity three days ago -> still shown
const streakShown = await js(`(() => {
  const raw = JSON.parse(localStorage.getItem('kalimni')||'{}');
  const d = new Date(); d.setDate(d.getDate()-3);
  const key = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  raw.streak = 5; raw.lastDay = key;
  localStorage.setItem('kalimni', JSON.stringify(raw));
  return key;
})()`);
await send('Page.navigate', { url: base });
await sleep(4500);
const streakText = await js(`(() => { const b=document.body.textContent.replace(/\\s+/g,' '); const i=b.indexOf('أيام متتالية'); return i<0 ? 'not found' : b.slice(Math.max(0,i-12), i+14); })()`);
console.log('last activity ' + streakShown + ' -> streak card: ' + streakText);
await shot('05-streak-grace');

// smart notice: four quiet days, then one notice only
await js(`(() => { const d=new Date(); d.setDate(d.getDate()-4); localStorage.setItem('kalimni:activity', String(d.getTime())); localStorage.removeItem('kalimni:notified'); return 1; })()`);
await send('Page.navigate', { url: base });
await sleep(4500);
const first = await js(`(() => { const b=document.querySelector('.comeback'); return b ? b.textContent.replace(/\\s+/g,' ') : 'none'; })()`);
await shot('06-comeback');
console.log('first visit after 4 quiet days: ' + first);
await send('Page.navigate', { url: base });
await sleep(4500);
const second = await js(`(() => { const b=document.querySelector('.comeback'); return b ? b.textContent.replace(/\\s+/g,' ') : 'none'; })()`);
console.log('second visit (must be none): ' + second);
console.log('exceptions: ' + JSON.stringify(exceptions.slice(0, 3)));
ws.close();
