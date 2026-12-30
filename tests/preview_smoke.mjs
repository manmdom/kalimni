import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const out = {};
async function waitFor(expr, ms = 12000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await h.evaluate(expr)) return true; await h.sleep(350); } return false; }
try {
  const seed = { name: 'محمد', xp: 40, done: [], level: 'A0', learned: [], streak: 1, levelDone: [], certName: 'M', account: { type: 'guest' }, introDone: true };
  await h.open('https://preview.kalimni.pages.dev/', 4000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://preview.kalimni.pages.dev/', 7000);
  await h.sleep(2500);
  out.home = await h.evaluate(`(()=>({h1:document.querySelector('h1')?.textContent||'', chunk:[...document.scripts].map(s=>s.src).filter(s=>s.includes('285.')).length}))()`);
  out.opened = await waitFor(`(()=>{const b=document.querySelector('.profile-mini')||document.querySelector('[aria-label="حسابي"]'); if(!b) return false; b.click(); return true;})()`, 8000);
  await h.sleep(2000);
  out.account = await h.evaluate(`(()=>({modal:!!document.querySelector('.modal'), text:(document.querySelector('.modal')?.innerText||'').replace(/\\n+/g,' | ').slice(0,400), hasSyncWord:(document.querySelector('.modal')?.innerText||'').includes('مزامنة'), hasCode:(document.querySelector('.modal')?.innerText||'').includes('كود')}))()`);
  await h.shot('preview-account.png');
  console.log(JSON.stringify(out, null, 1));
} finally { await h.close(); }
