import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  await h.open('https://kalimni.pages.dev/', 7000);
  await h.sleep(2500);
  const before = await h.evaluate(`(()=>{const b=document.querySelector('.name-gate-card .primary-btn'); if(!b) return {gate:false}; const cs=getComputedStyle(b); return {gate:true, disabled:b.disabled, opacity:cs.opacity, bg:cs.backgroundColor, color:cs.color, text:b.innerText.trim()};})()`);
  console.log('BEFORE', JSON.stringify(before));
  await h.shot('gate255-before.png');
  // type a name like a user
  await h.evaluate(`(()=>{const i=document.getElementById('gate-name'); if(!i) return 0; i.focus(); return 1;})()`);
  for (const ch of 'سالم') { await h.send('Input.dispatchKeyEvent', { type: 'keyDown', text: ch }); await h.send('Input.dispatchKeyEvent', { type: 'keyUp', text: ch }); await h.sleep(120); }
  await h.sleep(900);
  const after = await h.evaluate(`(()=>{const b=document.querySelector('.name-gate-card .primary-btn'); const i=document.getElementById('gate-name'); const cs=getComputedStyle(b); return {value:i&&i.value, disabled:b.disabled, opacity:cs.opacity, bg:cs.backgroundColor, color:cs.color};})()`);
  console.log('AFTER', JSON.stringify(after));
  await h.shot('gate255-after.png');
} finally { await h.close(); }
