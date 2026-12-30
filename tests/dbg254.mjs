import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
async function waitFor(expr, ms = 9000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await h.evaluate(expr)) return true; await h.sleep(300); } return false; }
try {
  const seed = { name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M', account: { type: 'guest' }, introDone: true };
  await h.open('https://kalimni.pages.dev/', 4000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); localStorage.removeItem('kalimni:v1:jomal-intro'); 1`);
  await h.open('https://kalimni.pages.dev/#/jomal', 7000); await h.sleep(2500);
  // raw audio probe
  const probe = await h.evaluate(`(async()=>{const u=location.origin+'/audio/d61c92d7.mp3';let code=0,type='';try{const r=await fetch(u,{cache:'no-store'});code=r.status;type=r.headers.get('content-type')}catch(e){return {fetchErr:String(e)}};const a=new Audio(u);const res=await new Promise((resolve)=>{let done=false;const fin=(o)=>{if(!done){done=true;resolve(o)}};a.onplaying=()=>fin({ev:'playing'});a.onerror=()=>fin({ev:'error',code:a.error&&a.error.code,msg:a.error&&a.error.message});a.play().then(()=>setTimeout(()=>fin({ev:'play-resolved'}),1500)).catch(e=>fin({ev:'play-rejected',name:e&&e.name,msg:String(e&&e.message)}));setTimeout(()=>fin({ev:'timeout'}),4000)});return {code,type,res};})()`);
  console.log('PROBE', JSON.stringify(probe));
  // step5 path
  await h.evaluate(`(()=>{const c=[...document.querySelectorAll('.jm-card')].find(x=>x.innerText.includes('تحيّة')); c&&c.click(); return 1;})()`); await h.sleep(1500);
  for (let i = 0; i < 3; i++) { await waitFor(`!!document.querySelector('.jm-actions .primary-btn')`); await h.evaluate(`(()=>{const b=document.querySelector('.jm-actions .primary-btn'); if(b) b.click(); return 1;})()`); await h.sleep(1200); }
  await waitFor(`(document.querySelector('.jm-step')||{}).textContent==='4 / 5'`);
  console.log('AT4', await h.evaluate(`({step:document.querySelector('.jm-step')?.textContent||'', skip:(document.querySelector('.skip-btn')?.textContent||'').trim()})`));
  await h.evaluate(`(()=>{const b=document.querySelector('.skip-btn'); if(b) b.click(); return 1;})()`);
  await h.sleep(1500);
  console.log('AFTER SKIP', await h.evaluate(`({step:document.querySelector('.jm-step')?.textContent||'', lesson:!!document.querySelector('.jm-lesson'), btns:[...document.querySelectorAll('.jm-lesson button')].map(b=>b.innerText.trim()).filter(Boolean).slice(-4)})`));
} finally { await h.close(); }
