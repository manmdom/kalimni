// Security check for the optional own-key free chat:
// the key must live in memory only (no localStorage, sessionStorage or IndexedDB),
// must never appear in the saved progress or the page markup, must be droppable with
// one button, and Gemini must not be offered as a provider. Runs against out/.
import { start } from './lib/harness.mjs';

const h = await start({ root: 'out' });
const PROFILE = { name: 'محمد', xp: 0, done: [], level: 'A1', learned: [], streak: 0, levelDone: [], certName: 'Mohammed Mansour' };
const KEY = 'sk-or-v1-testkey1234567890';
const problems = [];
const log = [];

const openChat = async () => {
  await h.evaluate(`(()=>{const n=[...document.querySelectorAll('button,a')].find(x=>(x.textContent||'').trim()==='أدوات الذكاء');if(n)n.click();return 1})()`);
  await h.sleep(900);
  await h.evaluate(`(()=>{const t=[...document.querySelectorAll('button')].find(b=>(b.textContent||'').trim()==='محادثة');if(t)t.click();return 1})()`);
  await h.sleep(900);
};
const clickText = async (text) => h.evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').trim()===${JSON.stringify(text)});if(!b)return false;b.click();return true})()`);
const storage = async () => h.evaluate(`(async()=>{
  const ls={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);ls[k]=localStorage.getItem(k);}
  const ss={}; for(let i=0;i<sessionStorage.length;i++){const k=sessionStorage.key(i);ss[k]=sessionStorage.getItem(k);}
  let dbs=[]; try{ dbs=(await indexedDB.databases()).map(d=>d.name); }catch(e){ dbs=['unavailable']; }
  return {ls, ss, dbs, html:document.documentElement.outerHTML, text:document.body.innerText};
})()`);

try {
  await h.open(h.url('/'));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(PROFILE))}); 1`);
  await h.evaluate(`localStorage.setItem('kalimni:ai-key', '{"provider":"gemini","key":"stale-old-key"}'); 1`);
  await h.open(h.url('/'), 3200);
  await openChat();

  // an old key left behind by the previous version must be wiped on load
  let s = await storage();
  if (s.ls['kalimni:ai-key']) problems.push('a stale key from the old version was not wiped on load');

  // open the optional key box
  if (!(await clickText('اربط مفتاحك (اختياري)'))) problems.push('the «اربط مفتاحك (اختياري)» button is missing');
  await h.sleep(700);
  s = await storage();
  if (!/المفتاح بيبقى في الذاكرة بس/.test(s.text)) problems.push('the memory-only warning is not shown');
  if (/Google Gemini/.test(s.text)) problems.push('Google Gemini is still offered as a provider');
  const providers = await h.evaluate(`[...document.querySelectorAll('.ai-keycard select option')].map(o=>o.textContent.trim())`);
  log.push({ providers });
  if (providers.some((p) => /gemini/i.test(p))) problems.push('the provider list still has Gemini');

  // type a key and use it
  await h.evaluate(`(()=>{const i=document.querySelector('input[aria-label="مفتاحك"]');if(!i)return false;i.focus();return true})()`);
  await h.typeText(KEY);
  await h.sleep(300);
  if (!(await clickText('استخدم المفتاح'))) problems.push('the «استخدم المفتاح» button is missing');
  await h.sleep(800);

  s = await storage();
  if (s.html.includes(KEY)) problems.push('the key appears in the page markup');
  if (JSON.stringify(s.ls).includes(KEY)) problems.push('the key was written to localStorage');
  if (JSON.stringify(s.ss).includes(KEY)) problems.push('the key was written to sessionStorage');
  if (JSON.stringify(s.ls['kalimni'] || '').includes(KEY)) problems.push('the key leaked into the saved progress');
  if (!/مفتاحك في الذاكرة/.test(s.text)) problems.push('the box does not say the key is in memory');
  if (!/امسح المفتاح/.test(s.text)) problems.push('the «امسح المفتاح» button is missing after using a key');

  // the free-chat box only appears once a key is in memory
  const hasFree = await h.evaluate(`!!document.querySelector('.ai-freechat input')`);
  if (!hasFree) problems.push('the free-chat box did not appear');

  // reload: the key must be gone
  await h.open(h.url('/'), 3200);
  await openChat();
  s = await storage();
  if (s.html.includes(KEY)) problems.push('the key survived a reload');
  if (JSON.stringify(s.ls).includes(KEY)) problems.push('the key survived a reload in localStorage');
  if (!(await clickText('اربط مفتاحك (اختياري)'))) problems.push('after reload the box did not come back empty');

  // use it again, then clear it from memory
  await h.sleep(600);
  await h.evaluate(`(()=>{const i=document.querySelector('input[aria-label="مفتاحك"]');if(!i)return false;i.focus();return true})()`);
  await h.typeText(KEY);
  await h.sleep(250);
  await clickText('استخدم المفتاح');
  await h.sleep(700);
  if (!(await clickText('امسح المفتاح'))) problems.push('«امسح المفتاح» did not clear the key');
  await h.sleep(700);
  s = await storage();
  if (/مفتاحك في الذاكرة/.test(s.text)) problems.push('the key is still in memory after «امسح المفتاح»');
  if (await h.evaluate(`!!document.querySelector('.ai-freechat input')`)) problems.push('the free-chat box stayed open after clearing the key');

  // the six conversations do not depend on any of this
  const chips = await h.evaluate(`[...document.querySelectorAll('button.chip')].map(b=>b.textContent.trim())`);
  log.push({ chips: chips.length });
  if (chips.length !== 6) problems.push(`the picker shows ${chips.length} situations, expected 6`);
  await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button.chip')][1];if(b)b.click();return 1})()`);
  await h.sleep(800);
  const choices = await h.evaluate(`document.querySelectorAll('button.ai-choice').length`);
  if (choices < 2) problems.push('a conversation does not start without a key');
  await h.shot('key-memory-only.png');
} catch (e) {
  problems.push('harness: ' + e.message);
}

for (const l of log) console.log(JSON.stringify(l));
if (problems.length) {
  console.log('\nKEY CHECK FAILED:');
  for (const p of problems) console.log('  - ' + p);
  process.exit(1);
}
console.log('\nKEY IS MEMORY-ONLY: OK');
process.exit(0);
