import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  await h.open('https://kalimni.pages.dev/?rum='+Date.now(), 9000); await h.sleep(5000);
  const r = await h.evaluate(`performance.getEntriesByType('resource').filter(e=>/beacon|rum|c8b8f9e8|cloudflareinsights/.test(e.name)).map(e=>({name:e.name.slice(0,90),status:e.responseStatus,size:e.transferSize,type:e.initiatorType}))`);
  console.log('RES', JSON.stringify(r));
  console.log('SCRIPT-TAG', await h.evaluate(`!!document.querySelector('script[src*="cloudflareinsights"]')`));
  console.log('APP', await h.evaluate(`!!document.querySelector('.app')`));
} finally { await h.close(); }
