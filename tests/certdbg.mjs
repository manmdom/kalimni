import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  await h.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false, screenWidth: 1280, screenHeight: 1000 });
  await h.open('https://kalimni.pages.dev/', 5000);
  console.log('URL', await h.evaluate('location.href'));
  console.log('LS', await h.evaluate(`(()=>{try{localStorage.setItem('kalimni','{}');return 'ok'}catch(e){return 'ERR '+e.message}})()`));
  const seed = { name:'سالم محمد الفيتوري', certName:'Salem Mohamed Alfitouri', level:'A0', xp:1240, streak:12, done:[], learned:['a'], levelDone:['A0'], introDone:true, account:{type:'guest'} };
  console.log('SEED', await h.evaluate(`(()=>{try{localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))});return 'ok'}catch(e){return 'ERR '+e.message}})()`));
  console.log('HAS', await h.evaluate(`localStorage.getItem('kalimni')`).then(v=>String(v).slice(0,60)));
} finally { await h.close(); }
