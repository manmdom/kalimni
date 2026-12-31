import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const B='https://kalimni.pages.dev/';
try {
  const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
  await h.open(B+'?v='+Date.now(), 8000); await h.sleep(1500);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))});1`);
  await h.open(B+'?v='+Date.now(), 8000); await h.sleep(1000);
  console.log('SHOT-1S', await h.shot('2.0.64-home-1s.png'));
  await h.sleep(4000);
  console.log('SHOT-5S', await h.shot('2.0.64-home-5s.png'));
  console.log('OPACITY', JSON.stringify(await h.evaluate(`[...document.querySelectorAll('*')].filter(e=>{const s=getComputedStyle(e);return parseFloat(s.opacity)>0&&parseFloat(s.opacity)<0.9&&e.innerText&&e.innerText.trim().length>5}).slice(0,6).map(e=>({t:e.innerText.trim().slice(0,25),o:getComputedStyle(e).opacity,tr:getComputedStyle(e).transform.slice(0,30)}))`)));
  await h.sleep(4000);
  console.log('SHOT-9S', await h.shot('2.0.64-home-9s.png'));
} finally { await h.close(); }
