import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:120, done:[], level:'A1', learned:['x'], streak:3, levelDone:['A0'], certName:'M', introDone:true, account:{type:'guest'} };
try {
  await h.open('https://kalimni.pages.dev/', 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/?v='+Date.now()+'#/videos', 7000); await h.sleep(2500);
  const t = await h.evaluate(`document.querySelector('.page-content').innerText`);
  console.log('VIDEOS', t.replace(/\n/g,' / ').slice(0,400));
  console.log('CARDS', JSON.stringify(await h.evaluate(`[...document.querySelectorAll('[class*=vid],[class*=video]')].map(x=>x.className).filter((v,i,a)=>a.indexOf(v)===i).slice(0,8)`)));
  await h.open('https://kalimni.pages.dev/?v='+Date.now()+'#/dialogues', 6000); await h.sleep(2000);
  console.log('DIA', (await h.evaluate(`document.querySelector('.page-content').innerText`)).replace(/\n/g,' / ').slice(0,260));
} finally { await h.close(); }
