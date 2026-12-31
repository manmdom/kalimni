import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const B = 'https://manmdom.github.io/medicine-in-90min/';
try {
  await h.open(B+'?v='+Date.now(), 10000); await h.sleep(3000);
  console.log('ROOT', (await h.evaluate(`document.body.innerText`)).replace(/\s+/g,' ').slice(0,180));
  console.log('SHOT', await h.shot('med7-root.png'));
  for (const r of ['bank','about','privacy','disclaimer']) {
    await h.open(B+'#/'+r, 7000); await h.sleep(1800);
    console.log(r.toUpperCase(), (await h.evaluate(`document.body.innerText`)).replace(/\s+/g,' ').slice(0,120));
    if (r==='about') console.log('SHOT', await h.shot('med7-about.png'));
  }
  await h.open(B+'#/bank', 7000); await h.sleep(1500);
  console.log('SHOT', await h.shot('med7-bank.png'));
} finally { await h.close(); }
