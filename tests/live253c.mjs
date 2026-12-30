import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
async function waitFor(expr, ms = 10000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await h.evaluate(expr)) return true; await h.sleep(300); } return false; }
try {
  const seed = { name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M', account: { type: 'guest' }, introDone: true };
  await h.open('https://kalimni.pages.dev/', 4000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); localStorage.setItem('kalimni:v1:jomal-intro', JSON.stringify(['A0'])); 1`);
  await h.open('https://kalimni.pages.dev/#/jomal', 7000);
  await h.sleep(2500);
  const gate = await h.evaluate(`!!document.querySelector('.signup-card')||!!document.querySelector('.name-gate')`);
  console.log('gateOnLoad=', gate);
  await waitFor(`document.querySelectorAll('.jm-card').length===30`);
  await h.evaluate(`(()=>{const c=[...document.querySelectorAll('.jm-card')].find(x=>x.innerText.includes('تحيّة')); c&&c.click(); return 1;})()`);
  await h.sleep(1500);
  for (let i = 0; i < 3; i++) { await waitFor(`!!document.querySelector('.jm-actions .primary-btn')`, 5000); await h.evaluate(`(()=>{const b=document.querySelector('.jm-actions .primary-btn'); if(b) b.click(); return 1;})()`); await h.sleep(1300); }
  await waitFor(`(document.querySelector('.jm-step')||{}).textContent==='4 / 5'`, 6000);
  const r = await h.evaluate(`(()=>({step:document.querySelector('.jm-step')?.textContent||'', skip:(document.querySelector('.skip-btn')?.textContent||'').trim(), rec:!!document.querySelector('.jm-rec'), opt:(document.querySelector('.jm-say-opt')?.textContent||'').trim()}))()`);
  console.log(JSON.stringify(r));
  await h.shot('live253-lesson.png');
} finally { await h.close(); }
