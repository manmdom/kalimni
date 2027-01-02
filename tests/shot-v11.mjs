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
const step = await h.evaluate(`(async()=>{
  const v=[...document.querySelectorAll('.video-stage video')];
  v[0].muted=true; v[1].muted=true;
  await v[0].play().catch(()=>{});
  await new Promise(r=>setTimeout(r,2000));
  const a={v0:v[0].paused,t0:+v[0].currentTime.toFixed(1)};
  await v[1].play().catch(()=>{});
  await new Promise(r=>setTimeout(r,2000));
  const b={v0:v[0].paused,t0:+v[0].currentTime.toFixed(1),v1:v[1].paused,t1:+v[1].currentTime.toFixed(1)};
  return JSON.stringify({afterFirst:a,afterSecond:b});
})()`);
console.log('SINGLE PLAYER:', step);
await h.shot('v11-videos.png');
process.exit(0);
