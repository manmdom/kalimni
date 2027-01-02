import { start } from '/workspace/kalimni/tests/lib/harness.mjs';
const h = await start({ root: 'out' });
const key = (n) => new Date(Date.now() - n*86400000).toISOString().slice(0,10);
const P = { name:'محمد', xp:250, done:[], level:'C1', learned:[], streak:8, levelDone:[], certName:'Mohammed',
  weekLog:{[key(0)]:{l:2,w:12,m:14}}, lastDay:key(0), goalMin:20, avatar:'', account:{type:'google',email:'abcrainbowclub@proton.me'}, introDone:true };
await h.open(h.url('/'));
await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(P))}); 1`);
await h.send('Emulation.setDeviceMetricsOverride', { width:390, height:844, deviceScaleFactor:2, mobile:true });
await h.open(h.url('/'), 4000); await h.sleep(1500);
await h.evaluate("(document.querySelectorAll('.nav-link')[7]||{click(){}}).click(); 1"); await h.sleep(3500);
// turn the Arabic captions on, then play the first video and hold a cue
const out = await h.evaluate(`(async()=>{
  const arBtn=[...document.querySelectorAll('.cap-toggle')][0];
  if(arBtn) arBtn.click();
  const v=[...document.querySelectorAll('.video-stage video')];
  v[0].muted=true; await v[0].play().catch(()=>{});
  await new Promise(r=>setTimeout(r,2500));
  const cap=document.querySelector('.cap-overlay .cap-ar');
  return JSON.stringify({capExists:!!cap,capText:cap?cap.textContent.slice(0,60):'',playing:v.filter(x=>!x.paused).length,total:v.length});
})()`);
console.log('CAPTIONS:', out);
await h.sleep(1200);
await h.shot('v12-captions.png');
process.exit(0);
