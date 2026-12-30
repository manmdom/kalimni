import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
try {
  await h.open('http://127.0.0.1:8765/kalimni/', 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('http://127.0.0.1:8765/kalimni/#/tongue', 7000); await h.sleep(2500);
  console.log('HASH', await h.evaluate('location.hash'), 'TG', await h.evaluate(`!!document.querySelector('.tg')`));
  console.log('CARD', JSON.stringify(await h.evaluate(`(()=>{const s=document.querySelector('.tg-sentence'); const st=document.querySelector('.tg-start'); if(!s) return null; const r=st.getBoundingClientRect(); return {sentence:s.innerText.slice(0,60), startW:Math.round(r.width), startH:Math.round(r.height), items:document.querySelectorAll('.tg-item').length}})()`)));
  await h.shot('tongue-1-sentence.png');
  await h.evaluate(`(()=>{document.querySelector('.tg-start').click(); return 1})()`);
  await h.sleep(500);
  await h.shot('tongue-2-count.png');
  console.log('COUNT', await h.evaluate(`(document.querySelector('.tg-count')||{}).innerText||''`));
} finally { await h.close(); }
