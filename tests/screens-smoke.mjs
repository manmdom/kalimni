// Opens every main screen of the built site in headless Chrome and fails when a
// screen is empty, throws, or logs a console error. Runs against out/, so it can
// gate a publish before anything reaches GitHub Pages.
import { start, fail } from './lib/harness.mjs';

const h = await start({ root: 'out' });
const PROFILE = { name: 'محمد', xp: 0, done: [], level: 'B1', learned: [], streak: 0, levelDone: [], certName: 'Mohammed Mansour' };

const SCREENS = [
  ['الرئيسية', 'dashboard'],
  ['مسار التعلّم', 'learn'],
  ['المفردات', 'vocabulary'],
  ['الأنماط', 'patterns'],
  ['الاستماع', 'listening'],
  ['المحادثة', 'dialogue'],
  ['أدوات الذكاء', 'ai'],
  ['مكتبة الفيديو', 'videos'],
  ['تحديد المستوى', 'placement'],
  ['إنجازاتك', 'achievements'],
];

const problems = [];
try {
  await h.open(h.url('/'));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(PROFILE))}); 1`);
  await h.open(h.url('/'), 3500);
  await h.evaluate(`(()=>{window.__errs=[];window.addEventListener('error',e=>window.__errs.push('error: '+e.message));
    const oe=console.error;console.error=(...a)=>{window.__errs.push('console.error: '+a.map(x=>String(x)).join(' '));oe.apply(console,a)};return 1})()`);

  for (const [label] of SCREENS) {
    const clicked = await h.evaluate(`(()=>{const n=[...document.querySelectorAll('button,a')].find(x=>(x.textContent||'').trim()===${JSON.stringify(label)});if(!n)return false;n.click();return true})()`);
    await h.sleep(1400);
    const info = await h.evaluate(`(()=>({len:(document.body.innerText||'').trim().length,errs:(window.__errs||[]).slice(-6)}))()`);
    await h.shot(`screen-${label.replace(/[^\u0621-\u064A a-zA-Z0-9]/g, '')}.png`);
    if (!clicked) problems.push(`${label}: nav item not found`);
    else if (!info || info.len < 120) problems.push(`${label}: screen looks empty (${info ? info.len : 0} chars)`);
    if (info && info.errs && info.errs.length) problems.push(`${label}: ${info.errs.join(' | ')}`);
    console.log(`${label}: ${clicked ? 'opened' : 'MISSING'} · ${info ? info.len : 0} chars${info && info.errs.length ? ' · ' + info.errs.length + ' console error(s)' : ''}`);
  }

  // the situations library lives inside the AI tools screen
  const sit = await h.evaluate(`(()=>{const t=document.body.innerText||'';return {has: t.includes('موقف'), count:(t.match(/من (\\d+) موقف/)||[])[1]||''}})()`);
  console.log('situations library:', sit.has ? 'present' : 'NOT FOUND', sit.count ? `· ${sit.count} total` : '');
  if (!sit.has) problems.push('situations: library text not found on the AI tools screen');
} catch (e) {
  problems.push('harness: ' + e.message);
}

if (problems.length) {
  console.log('\nSCREEN CHECK FAILED:');
  for (const p of problems) console.log('  - ' + p);
  process.exit(1);
}
console.log('\nALL SCREENS OK');
process.exit(0);
