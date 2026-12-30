import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
try {
  await h.open('https://kalimni.pages.dev/', 4500);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/', 6000); await h.sleep(2500);
  console.log(JSON.stringify(await h.evaluate(`[...document.querySelectorAll('button,a')].map(b=>({c:b.className,t:(b.innerText||'').trim().slice(0,24)})).filter(x=>x.t).slice(0,25)`)));
} finally { await h.close(); }
