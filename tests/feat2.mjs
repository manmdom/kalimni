import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:120, done:[], level:'A1', learned:['x'], streak:3, levelDone:['A0'], certName:'M', introDone:true, account:{type:'guest'} };
try {
  await h.open('https://kalimni.pages.dev/', 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/?v='+Date.now(), 7000); await h.sleep(2500);
  for (const label of ['الفيديوهات','الإنجازات']) {
    const ok = await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button')].filter(x=>x.innerText.trim()===${JSON.stringify(label)}); if(!b.length) return false; b[b.length-1].click(); return true})()`);
    await h.sleep(2000);
    const t = await h.evaluate(`document.querySelector('.page-content').innerText`);
    console.log('TAB', label, ok, t.replace(/\n/g,' / ').slice(0,300));
  }
  console.log('VID', JSON.stringify(await h.evaluate(`[...document.querySelectorAll('a,button')].filter(x=>/فيديو|video/i.test(x.innerText||'')).map(x=>x.innerText.trim()).slice(0,6)`)));
} finally { await h.close(); }
