import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts', profile: '/tmp/swprof', keepProfile: true });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
try {
  await h.open('https://kalimni.pages.dev/', 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/?v='+Date.now()+'#/tongue', 8000); await h.sleep(3000);
  const st = await h.evaluate(`(async()=>{ const r=await navigator.serviceWorker.getRegistration(); const keys=await caches.keys(); return {ctrl:!!navigator.serviceWorker.controller, reg:!!r, scope:r&&r.scope, caches:keys} })()`);
  console.log('PRE', JSON.stringify(st));
  console.log('PRE-APP', await h.evaluate(`!!document.querySelector('.app')`), 'fail', await h.evaluate(`!!document.getElementById('boot-fail')`));
  console.log('PRE-VER', await h.evaluate(`fetch('/version.json?cb='+Date.now()).then(r=>r.json()).then(j=>j.versionName)`));
} finally { await h.close(); }
