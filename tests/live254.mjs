import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const out = {};
async function waitFor(expr, ms = 10000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await h.evaluate(expr)) return true; await h.sleep(300); } return false; }
async function clickText(t) { return await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>(x.innerText||'').trim().includes(${JSON.stringify(t)})); if(!b) return false; b.click(); return true;})()`); }
try {
  const seed = { name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M', account: { type: 'guest' }, introDone: true };
  await h.open('https://kalimni.pages.dev/', 4000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); localStorage.removeItem('kalimni:v1:jomal-intro'); localStorage.removeItem('kalimni:v1:jomal-done'); 1`);
  // 1) jomal A0 intro: tap a drill word
  await h.open('https://kalimni.pages.dev/#/jomal', 7000);
  await h.sleep(2500);
  out.intro = await h.evaluate(`(()=>({title:document.querySelector('.jm-intro h2')?.textContent||'', words:[...document.querySelectorAll('.jm-intro-words button')].map(b=>b.innerText.trim().replace(/\\s+/g,' '))}))()`);
  await h.evaluate(`(()=>{const b=document.querySelectorAll('.jm-intro-words button')[0]; if(b) b.click(); return 1;})()`);
  await h.sleep(2000);
  out.afterTap = await h.evaluate(`(()=>({err:document.querySelector('.jm-err')?.textContent||'', busy:!!document.querySelector('.jm-intro-words button.is-loading'), first:(document.querySelectorAll('.jm-intro-words button')[0]?.innerText||'').trim().replace(/\\s+/g,' ')}))()`);
  await h.shot('live254-intro.png');
  // 2) step 5/5 finish button
  await h.open('https://kalimni.pages.dev/#/jomal', 7000); await h.sleep(2000);
  await h.evaluate(`(()=>{const c=[...document.querySelectorAll('.jm-card')].find(x=>x.innerText.includes('تحيّة')); c&&c.click(); return 1;})()`);
  await h.sleep(1500);
  for (let i = 0; i < 3; i++) { await waitFor(`!!document.querySelector('.jm-actions .primary-btn')`, 5000); await h.evaluate(`(()=>{const b=document.querySelector('.jm-actions .primary-btn'); if(b) b.click(); return 1;})()`); await h.sleep(1200); }
  await waitFor(`(document.querySelector('.jm-step')||{}).textContent==='4 / 5'`, 6000);
  await h.evaluate(`(()=>{const b=document.querySelector('.skip-btn'); if(b) b.click(); return 1;})()`);
  await waitFor(`(document.querySelector('.jm-step')||{}).textContent==='5 / 5'`, 6000);
  await h.sleep(800);
  out.step5 = await h.evaluate(`(()=>({step:document.querySelector('.jm-step')?.textContent||'', finish:(document.querySelector('.jm-actions .skip-btn')?.textContent||'').trim()}))()`);
  await h.shot('live254-step5.png');
  // 3) 60s skip goes to step 2, not 3
  await h.open('https://kalimni.pages.dev/#/try', 7000); await h.sleep(2500);
  await clickText('تخطّى'); await h.sleep(1500);
  out.trySkip = await h.evaluate(`document.querySelector('.kt-count')?.textContent||''`);
  await h.shot('live254-try-skip.png');
  // 4) legacy route #/lessons
  await h.open('https://kalimni.pages.dev/#/lessons', 7000); await h.sleep(2500);
  out.lessons = await h.evaluate(`(()=>({hash:location.hash, h1:document.querySelector('h1')?.textContent||'', nav:document.querySelector('.nav-link.active')?.textContent||'', toast:document.querySelector('.toast')?.textContent||''}))()`);
  // 5) account modal scroll
  await h.evaluate(`(()=>{const b=document.querySelector('.profile-mini'); if(b) b.click(); return 1;})()`);
  await h.sleep(1800);
  out.modal = await h.evaluate(`(()=>{const m=document.querySelector('.modal'); if(!m) return {open:false}; const cs=getComputedStyle(m); return {open:true, scrollH:m.scrollHeight, clientH:m.clientHeight, overflowY:cs.overflowY, maxH:cs.maxHeight, canScroll:m.scrollHeight>m.clientHeight+2};})()`);
  await h.shot('live254-account.png');
  console.log(JSON.stringify(out, null, 1));
} finally { await h.close(); }
