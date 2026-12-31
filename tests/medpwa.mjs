import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  await h.open('https://manmdom.github.io/medicine-in-90min/?v='+Date.now(), 10000); await h.sleep(4000);
  console.log('TITLE', await h.evaluate(`document.title`));
  console.log('REG', JSON.stringify(await h.evaluate(`(async()=>{const r=await navigator.serviceWorker.getRegistration();return {scope:r&&r.scope,active:!!(r&&r.active),installing:!!(r&&r.installing),waiting:!!(r&&r.waiting),ctrl:!!navigator.serviceWorker.controller}})()`)));
  console.log('CACHES', JSON.stringify(await h.evaluate(`caches.keys()`)));
  console.log('MANIFEST', JSON.stringify(await h.evaluate(`fetch('manifest.webmanifest').then(r=>r.json()).then(j=>({name:j.name,start:j.start_url,scope:j.scope,display:j.display,icons:(j.icons||[]).map(i=>i.src)}))`)));
  console.log('SHOT', await h.shot('medicine-pwa.png'));
  await h.open('https://manmdom.github.io/medicine-in-90min/?v='+Date.now(), 9000); await h.sleep(2500);
  console.log('RELOAD ctrl', await h.evaluate(`!!navigator.serviceWorker.controller`), 'app', await h.evaluate(`!!document.querySelector('nav,main,header')`));
} finally { await h.close(); }
