import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true,
  account:{ type:'email', email:'mohamed.abdulrahman.altrabelsi@libyatelecom.com.ly', uid:'uid-demo', verified:true } };
const S = JSON.stringify(JSON.stringify(seed));
async function load(base, tag){
  await h.open(base, 4500);
  await h.evaluate(`localStorage.setItem('kalimni', ${S}); 1`);
  await h.open(base, 6000); await h.sleep(2500);
  const chip = await h.evaluate(`(()=>{const e=document.querySelector('.top-xp');return e?{text:e.innerText.trim(),w:Math.round(e.getBoundingClientRect().width)}:null})()`);
  const avatarTag = await h.evaluate(`(()=>{const e=document.querySelector('.top-avatar');return e?e.tagName:'none'})()`);
  return {chip, avatarTag};
}
try {
  // ---- BEFORE: 2.0.55 deployment alias ----
  const before = await load('https://02374a0b.kalimni.pages.dev/', 'before');
  await h.evaluate(`(()=>{const b=document.querySelector('.top-avatar'); if(b) b.click(); return 1})()`);
  await h.sleep(1200);
  const beforeModal = await h.evaluate(`!!document.querySelector('.modal')`);
  const beforeFilePicker = await h.evaluate(`(()=>{const e=document.querySelector('.top-avatar');return e?e.tagName:'none'})()`);
  await h.shot('256-before-avatar.png');
  console.log('BEFORE', JSON.stringify({...before, modalOpened: beforeModal}));

  // ---- AFTER: live 2.0.56 ----
  const after = await load('https://kalimni.pages.dev/', 'after');
  await h.evaluate(`(()=>{const b=document.querySelector('.top-avatar'); if(b) b.click(); return 1})()`);
  await h.sleep(1500);
  const afterModal = await h.evaluate(`(()=>{const m=document.querySelector('.modal');return m?{open:true,title:(m.querySelector('h2')||{}).innerText||''}:{open:false}})()`);
  await h.shot('256-after-account.png');
  const emailBox = await h.evaluate(`(()=>{const e=document.querySelector('.acct-email'); if(!e) return null; const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return {text:e.innerText, dir:cs.direction, wrap:cs.overflowWrap, w:Math.round(r.width), h:Math.round(r.height), lh:cs.lineHeight, fs:cs.fontSize, scrollW:e.scrollWidth, clientW:e.clientWidth}})()`);
  console.log('AFTER', JSON.stringify({...after, modal: afterModal}));
  console.log('EMAIL', JSON.stringify(emailBox));

  // close sheet, screenshot the header chip alone at 390
  await h.evaluate(`(()=>{const c=document.querySelector('.modal-close'); if(c) c.click(); return 1})()`);
  await h.sleep(800);
  await h.shot('256-header-xp.png');
} finally { await h.close(); }
