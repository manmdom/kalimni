import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  await h.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false, screenWidth: 1280, screenHeight: 1000 });
  await h.open('https://kalimni.pages.dev/', 5000);
  const seed = { name:'سالم محمد الفيتوري', certName:'Salem Mohamed Alfitouri', level:'A0', xp:1240, streak:12, done:[], learned:['a'], levelDone:['A0'], introDone:true, account:{type:'guest'} };
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/?v='+Date.now()+'#/achievements', 7000);
  await h.sleep(2000);
  console.log('URL', await h.evaluate('location.href'));
  console.log('BTNS', JSON.stringify(await h.evaluate(`(()=>{try{return [...document.querySelectorAll('button')].map(b=>b.innerText.trim()).filter(Boolean).slice(0,25)}catch(e){return ['ERR '+e.message]}})()`)));
} finally { await h.close(); }
