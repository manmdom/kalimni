import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  const seed = { name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M', account: { type: 'guest' }, introDone: true };
  await h.open('https://kalimni.pages.dev/', 3500);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); localStorage.removeItem('kalimni:v1:jomal-intro'); 1`);
  await h.open('https://kalimni.pages.dev/#/jomal', 6000); await h.sleep(2500);
  const rect = await h.evaluate(`(()=>{const b=document.querySelectorAll('.jm-intro-words button')[0]; if(!b) return null; const r=b.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2), label:b.innerText.trim()};})()`);
  console.log('RECT', JSON.stringify(rect));
  await h.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
  await h.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
  await h.sleep(2500);
  console.log('AFTER TRUSTED TAP', JSON.stringify(await h.evaluate(`({err:document.querySelector('.jm-err')?.textContent||'', busy:!!document.querySelector('.jm-intro-words button.is-loading')})`)));
  await h.shot('live254-intro.png');
} finally { await h.close(); }
