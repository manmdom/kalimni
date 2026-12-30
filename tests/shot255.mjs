import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
async function waitFor(expr, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await h.evaluate(expr)) return true; await h.sleep(250); } return false; }
try {
  const seed = { name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M', account: { type: 'guest' }, introDone: true };
  await h.open('https://kalimni.pages.dev/', 4000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); localStorage.setItem('kalimni:v1:jomal-intro', JSON.stringify(['A0'])); 1`);
  await h.open('https://kalimni.pages.dev/#/jomal', 7000); await h.sleep(2500);
  console.log('gate?', await h.evaluate(`!!document.querySelector('.name-gate')`));
  await h.evaluate(`(()=>{const c=[...document.querySelectorAll('.jm-card')].find(x=>x.innerText.includes('تحيّة')); c&&c.click(); return 1;})()`);
  await h.sleep(1500);
  for (let i = 0; i < 5; i++) {
    const st = await h.evaluate(`(()=>({step:document.querySelector('.jm-step')?.textContent||'', primary:!!document.querySelector('.jm-actions .primary-btn'), skip:!!document.querySelector('.skip-btn')}))()`);
    if (st.step === '5 / 5') break;
    if (st.primary) await h.evaluate(`(()=>{const b=document.querySelector('.jm-actions .primary-btn'); b&&b.click(); return 1;})()`);
    else if (st.skip) await h.evaluate(`(()=>{const b=document.querySelector('.skip-btn'); b&&b.click(); return 1;})()`);
    await h.sleep(1300);
  }
  await waitFor(`(document.querySelector('.jm-step')||{}).textContent==='5 / 5'`, 5000);
  console.log('step', await h.evaluate(`document.querySelector('.jm-step')?.textContent||''`));
  await h.shot('step5-255.png');
} finally { await h.close(); }
