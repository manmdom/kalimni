import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts', profile: '/tmp/swprof', keepProfile: true });
const info = async () => h.evaluate(`(async()=>{const r=await navigator.serviceWorker.getRegistration();const keys=await caches.keys();return {ctrl:!!navigator.serviceWorker.controller,scope:r&&r.scope,caches:keys,ver:await fetch('/version.json?cb='+Date.now()).then(r=>r.json()).then(j=>j.versionName).catch(e=>'ERR')}})()`);
const state = async () => h.evaluate(`({app:!!document.querySelector('.app'),fail:!!document.getElementById('boot-fail'),guard:sessionStorage.getItem('kalimni:chunk-reload-at'),text:(document.body.innerText||'').replace(/\\s+/g,' ').slice(0,120)})`);
try {
  await h.open('https://kalimni.pages.dev/?v='+Date.now(), 6000); await h.sleep(4000);
  console.log('AFTER-UPGRADE', JSON.stringify(await info()));
  for (const route of ['tongue','jomal']) {
    await h.open('https://kalimni.pages.dev/?r='+route+'#/'+route, 7000); await h.sleep(2500);
    console.log('ROUTE', route, JSON.stringify(await state()));
    console.log('SHOT', await h.shot('2.0.62-'+route+'.png'));
  }
  // chunk guard: block chunks, expect one auto reload then boot-fail
  await h.send('Network.enable'); await h.send('Network.setBlockedURLs', { urls: ['*_next/static/chunks/*'] });
  await h.evaluate(`sessionStorage.removeItem('kalimni:chunk-reload-at');1`);
  await h.open('https://kalimni.pages.dev/?c='+Date.now()+'#/tongue', 7000); await h.sleep(3000);
  console.log('CHUNK-BLOCKED-1', JSON.stringify(await state()));
  await h.sleep(4000);
  console.log('CHUNK-BLOCKED-2', JSON.stringify(await state()));
  console.log('SHOT', await h.shot('2.0.62-chunkguard.png'));
  await h.send('Network.setBlockedURLs', { urls: [] });
  await h.open('https://kalimni.pages.dev/?c2='+Date.now()+'#/tongue', 7000); await h.sleep(2500);
  console.log('RECOVERED', JSON.stringify(await state()));
} finally { await h.close(); }
