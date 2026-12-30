import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
const S = JSON.stringify(JSON.stringify(seed));
try {
  await h.open('https://kalimni.pages.dev/', 4500);
  await h.evaluate(`localStorage.setItem('kalimni', ${S}); 1`);
  await h.open('https://kalimni.pages.dev/', 6000); await h.sleep(2500);
  await h.evaluate(`(()=>{const b=[...document.querySelectorAll('.nav-link')].find(x=>x.innerText.includes('الدروس')); b&&b.click(); return !!b})()`);
  await h.sleep(2000);
  console.log('PATH', await h.evaluate('location.hash'));
  console.log('BTN-CLASSES', await h.evaluate(`[...new Set([...document.querySelectorAll('button')].map(b=>b.className))].slice(0,20).join(' | ')`));
  console.log('TEXT', (await h.evaluate(`document.querySelector('.page-content').innerText`)).slice(0,400).replace(/\n/g,' / '));
} finally { await h.close(); }
