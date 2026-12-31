import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
try {
  await h.open('https://kalimni.pages.dev/?cb='+Date.now(), 6000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/?intro=1&cb='+Date.now(), 6000); await h.sleep(1500);
  console.log('INTRO-TEXT', (await h.evaluate(`document.body.innerText`)).replace(/\s+/g,' ').slice(0,300));
  console.log('SHOT', await h.shot('2.0.63-home.png'));
  await h.open('https://kalimni.pages.dev/?d='+Date.now()+'#/dialogues', 7000); await h.sleep(2500);
  console.log('DIALOGUES', (await h.evaluate(`document.body.innerText`)).replace(/\s+/g,' ').slice(0,260));
  console.log('SHOT', await h.shot('2.0.63-dialogues.png'));
} finally { await h.close(); }
