import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'C1', learned:[], streak:0, levelDone:['A0','A1','A2','B1','B2'], certName:'M', introDone:true,
  openLevels:['A0','A1','A2','B1','B2','C1'], account:{type:'guest'} };
try {
  await h.open('https://kalimni.pages.dev/', 4500);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/', 6000); await h.sleep(2500);
  await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='الدروس'); b&&b.click(); return !!b})()`);
  await h.sleep(1600);
  // pick C1 chip
  await h.evaluate(`(()=>{const c=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='C1'); if(c) c.click(); return !!c})()`);
  await h.sleep(1200);
  const found = await h.evaluate(`(()=>{const r=[...document.querySelectorAll('.k-lrow')].find(x=>x.innerText.includes('الماضي التام المستمر')); if(!r) return {found:false, sample:[...document.querySelectorAll('.k-lrow')].slice(0,4).map(x=>x.innerText.split('\\n')[0])}; r.click(); return {found:true}})()`);
  console.log('ROW', JSON.stringify(found));
  await h.sleep(2000);
  const res = await h.evaluate(`(()=>({modal:!!document.querySelector('.modal, .lesson-modal'), lpCards:document.querySelectorAll('.lp').length, txBtns:document.querySelectorAll('.lp-tx').length, title:(document.querySelector('.ls-banner h2')||{}).innerText||'', anyPodcastText:document.body.innerText.includes('بودكاست الدرس')}))()`);
  console.log('NOEP', JSON.stringify(res));
  await h.shot('pod258-noep.png');
} finally { await h.close(); }
