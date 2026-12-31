import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const B = 'https://kalimni.pages.dev/';
try {
  await h.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__errs=[];addEventListener('error',e=>window.__errs.push(String(e.message||e.error)));addEventListener('unhandledrejection',e=>window.__errs.push('rej:'+String(e.reason&&e.reason.message||e.reason)));` });
  const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
  await h.open(B+'?v='+Date.now(), 9000); await h.sleep(2500);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))});1`);
  await h.open(B+'?v='+Date.now(), 9000); await h.sleep(3000);
  console.log('VER', await h.evaluate(`fetch('/version.json?cb='+Date.now()).then(r=>r.json()).then(j=>j.versionName+'/'+j.versionCode)`));
  console.log('APP', await h.evaluate(`!!document.querySelector('.app')`), 'bootfail', await h.evaluate(`!!document.getElementById('boot-fail')`));
  console.log('ERRS', JSON.stringify(await h.evaluate(`window.__errs||[]`)));
  console.log('SHOT', await h.shot('2.0.64-home.png'));
  for (const r of ['tongue','jomal','vocab']) {
    await h.open(B+'?r='+r+'&v='+Date.now()+'#/'+r, 8000); await h.sleep(2200);
    console.log(r.toUpperCase(), (await h.evaluate(`document.body.innerText`)).replace(/\s+/g,' ').slice(0,90), '| errs', JSON.stringify(await h.evaluate(`window.__errs||[]`)));
    if (r==='tongue') console.log('SHOT', await h.shot('2.0.64-tongue.png'));
  }
  // motion/number check: measure an animating number over time
  await h.open(B+'?m=1&v='+Date.now(), 8000); await h.sleep(1200);
  const a = await h.evaluate(`document.body.innerText.replace(/\\s+/g,' ').slice(0,80)`);
  await h.sleep(1500);
  const b = await h.evaluate(`document.body.innerText.replace(/\\s+/g,' ').slice(0,80)`);
  console.log('NUM0', a); console.log('NUM1', b);
  console.log('MOTION-LIB', await h.evaluate(`!!(window.matchMedia&&1)`));
} finally { await h.close(); }
