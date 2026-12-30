import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
try {
  await h.open('https://kalimni.pages.dev/', 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/?v='+Date.now()+'#/tongue', 7000); await h.sleep(2500);
  console.log('AR', await h.evaluate(`document.querySelector('.tg-ar').innerText`));
  await h.shot('tongue-live.png');
} finally { await h.close(); }
