import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  await h.open('https://kalimni.pages.dev/', 7000);
  await h.sleep(2500);
  const before = await h.evaluate(`(()=>{const b=document.querySelector('.name-gate-card .primary-btn'); const cs=getComputedStyle(b); return {disabled:b.disabled, opacity:cs.opacity, bg:cs.backgroundColor, color:cs.color, cursor:cs.cursor};})()`);
  console.log('GATE BEFORE', JSON.stringify(before));
  await h.shot('gate255-before.png');
  await h.evaluate(`(()=>{const i=document.getElementById('gate-name'); i&&i.focus(); return 1;})()`);
  for (const ch of 'سالم') { await h.send('Input.dispatchKeyEvent', { type: 'keyDown', text: ch }); await h.send('Input.dispatchKeyEvent', { type: 'keyUp', text: ch }); await h.sleep(120); }
  await h.sleep(900);
  const after = await h.evaluate(`(()=>{const b=document.querySelector('.name-gate-card .primary-btn'); const cs=getComputedStyle(b); return {value:document.getElementById('gate-name').value, disabled:b.disabled, opacity:cs.opacity, bg:cs.backgroundColor, color:cs.color, shadow:cs.boxShadow};})()`);
  console.log('GATE AFTER', JSON.stringify(after));
  await h.shot('gate255-after.png');
  // step 5/5 button style
  await h.evaluate(`localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:0,done:[],level:'A0',learned:[],streak:0,levelDone:[],certName:'M',account:{type:'guest'},introDone:true})); localStorage.setItem('kalimni:v1:jomal-intro', JSON.stringify(['A0'])); 1`);
  await h.open('https://kalimni.pages.dev/#/jomal', 7000); await h.sleep(2200);
  await h.evaluate(`(()=>{const c=[...document.querySelectorAll('.jm-card')].find(x=>x.innerText.includes('تحيّة')); c&&c.click(); return 1;})()`);
  await h.sleep(1400);
  for (let i = 0; i < 4; i++) {
    const st = await h.evaluate(`(()=>({step:document.querySelector('.jm-step')?.textContent||'', primary:!!document.querySelector('.jm-actions .primary-btn'), skip:!!document.querySelector('.skip-btn')}))()`);
    if (st.step === '5 / 5') break;
    if (st.primary) await h.evaluate(`(()=>{const b=document.querySelector('.jm-actions .primary-btn'); b&&b.click(); return 1;})()`);
    else if (st.skip) await h.evaluate(`(()=>{const b=document.querySelector('.skip-btn'); b&&b.click(); return 1;})()`);
    await h.sleep(1300);
  }
  const s5 = await h.evaluate(`(()=>{const b=document.querySelector('.jm-actions .primary-btn'); if(!b) return {found:false}; const cs=getComputedStyle(b); return {found:true, text:b.innerText.trim(), bg:cs.backgroundColor, color:cs.color, border:cs.borderTopWidth+' '+cs.borderTopColor, opacity:cs.opacity};})()`);
  console.log('STEP5', JSON.stringify(s5));
  await h.shot('step5-255.png');
} finally { await h.close(); }
