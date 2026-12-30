import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:120, done:[], level:'A1', learned:['x','y','z'], streak:3, levelDone:['A0'], certName:'M', introDone:true, account:{type:'guest'} };
try {
  await h.open('https://kalimni.pages.dev/', 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/?v='+Date.now(), 7000); await h.sleep(2500);
  const nav = async (label) => { await h.evaluate(`(()=>{const b=[...document.querySelectorAll('.k-nav button, .nav-link, nav button')].find(x=>x.innerText.trim()===${JSON.stringify(label)}); if(b) b.click(); return !!b})()`); await h.sleep(1500); };
  console.log('HOME', (await h.evaluate(`document.querySelector('.page-content').innerText`)).replace(/\n/g,' / ').slice(0,320));
  await nav('الدروس');
  console.log('LEARN', (await h.evaluate(`document.querySelector('.page-content').innerText`)).replace(/\n/g,' / ').slice(0,420));
  console.log('LEARN-CHIPS', JSON.stringify(await h.evaluate(`[...document.querySelectorAll('.chip,.k-lvl,.k-chip')].map(x=>x.innerText.trim()).slice(0,10)`)));
  await nav('البودكاست');
  console.log('PODS', JSON.stringify(await h.evaluate(`[...document.querySelectorAll('.pod-levels .chip')].map(x=>x.innerText.replace(/\\n/g,' ').trim())`)));
  console.log('POD-COUNT', await h.evaluate(`document.querySelectorAll('.pod-card').length`));
  await nav('الفيديوهات');
  console.log('VIDEOS', (await h.evaluate(`document.querySelector('.page-content').innerText`)).replace(/\n/g,' / ').slice(0,260));
  console.log('VIDEO-COUNT', await h.evaluate(`document.querySelectorAll('.vid-card, .video-card, .k-vcard, .vcard').length`));
  await nav('الإنجازات');
  console.log('ACH', (await h.evaluate(`document.querySelector('.page-content').innerText`)).replace(/\n/g,' / ').slice(0,420));
  console.log('BADGES', await h.evaluate(`document.querySelectorAll('.badge').length`));
  await nav('المفردات');
  console.log('VOCAB', (await h.evaluate(`document.querySelector('.page-content').innerText`)).replace(/\n/g,' / ').slice(0,200));
} finally { await h.close(); }
