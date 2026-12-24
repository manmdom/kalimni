import { start } from '/workspace/kalimni/tests/lib/harness.mjs';
const h = await start({ root: 'out' });
const key = (n) => new Date(Date.now() - n*86400000).toISOString().slice(0,10);
const P = { name:'محمد', xp:250, done:[], level:'C1', learned:[], streak:8, levelDone:[], certName:'Mohammed',
  weekLog:{[key(0)]:{l:2,w:12,m:14}}, lastDay:key(0), goalMin:20, avatar:'', account:{type:'google',email:'abcrainbowclub@proton.me'}, introDone:true };
await h.open(h.url('/'));
await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(P))}); 1`);
await h.send('Emulation.setDeviceMetricsOverride', { width:390, height:844, deviceScaleFactor:2, mobile:true });
await h.open(h.url('/'), 4000); await h.sleep(1200);
await h.evaluate("(document.querySelectorAll('.nav-link')[7]||{click(){}}).click(); 1"); await h.sleep(3000);
const r = await h.evaluate(`(async()=>{
  document.querySelectorAll('.cap-toggle')[0].click();
  const v=[...document.querySelectorAll('.video-stage video')];
  v[0].muted=true; await v[0].play().catch(()=>{});
  await new Promise(r=>setTimeout(r,2500));
  const caps=document.querySelectorAll('.cap-ar').length;
  const el=v[0].closest('.video-stage');
  const before={paused:v[0].paused,t:+v[0].currentTime.toFixed(1),caps};
  document.querySelectorAll('.stage-fs')[0].click();
  await new Promise(r=>setTimeout(r,1500));
  const after={fs:(document.fullscreenElement||{}).className||'',paused:v[0].paused,t:+v[0].currentTime.toFixed(1),caps:document.querySelectorAll('.cap-ar').length};
  return JSON.stringify({before,after});
})()`);
console.log('FS+CAP:', r);
await h.shot('v13-fs.png');
process.exit(0);
