import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  await h.open('https://manmdom.github.io/medicine-in-90min/?v='+Date.now(), 12000); await h.sleep(6000);
  console.log('ONLINE ctrl', await h.evaluate(`!!navigator.serviceWorker.controller`), 'caches', JSON.stringify(await h.evaluate(`caches.keys()`)));
  await h.send('Network.enable');
  await h.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await h.open('https://manmdom.github.io/medicine-in-90min/#/bank', 8000); await h.sleep(4000);
  console.log('OFFLINE text', (await h.evaluate(`document.body.innerText`)).replace(/\s+/g,' ').slice(0,160));
  console.log('OFFLINE app', await h.evaluate(`!!document.querySelector('nav,main,header')`));
  console.log('SHOT', await h.shot('medicine-offline.png'));
  await h.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
} finally { await h.close(); }
