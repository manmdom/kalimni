import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
const S = JSON.stringify(JSON.stringify(seed));
try {
  await h.open('https://kalimni.pages.dev/', 4500);
  await h.evaluate(`localStorage.setItem('kalimni', ${S}); 1`);
  await h.open('https://kalimni.pages.dev/', 6000); await h.sleep(2500);
  const ok = await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>x.innerText.trim()==='ابدأ الدرس'); if(!b) return false; b.click(); return true})()`);
  await h.sleep(2500);
  console.log('CLICKED', ok, 'modal', await h.evaluate(`!!document.querySelector('.modal, .lesson-modal')`));
  console.log('LP', await h.evaluate(`(()=>{const lp=document.querySelector('.lp'); if(!lp) return {lp:false}; const tx=document.querySelector('.lp-tx'); const r=tx?tx.getBoundingClientRect():null; const cs=tx?getComputedStyle(tx):null; return {lp:true, title:(lp.querySelector('.lp-info b')||{}).innerText||'', tx:!!tx, txText:tx?tx.innerText.trim():'', w:r?Math.round(r.width):0, h:r?Math.round(r.height):0, bg:cs?cs.backgroundColor:'', lines:lp.querySelectorAll('.lp-line').length}})()`));
  await h.shot('pod258-probe.png');
} finally { await h.close(); }
