import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  await h.open('https://manmdom.github.io/medicine-in-90min/?v=1798705346', 9000); await h.sleep(4000);
  console.log('URL', await h.evaluate(`location.href`));
  console.log('TITLE', await h.evaluate(`document.title`));
  console.log('TEXT', (await h.evaluate(`document.body.innerText`)).replace(/\s+/g,' ').slice(0,300));
  console.log('SHOT', await h.shot('medicine-90min-v5.png'));
} finally { await h.close(); }
