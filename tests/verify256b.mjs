import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true,
  account:{ type:'email', email:'mohamed.abdulrahman.altrabelsi@libyatelecom.com.ly', uid:'uid-demo', verified:true } };
const S = JSON.stringify(JSON.stringify(seed));
try {
  await h.open('https://kalimni.pages.dev/', 4500);
  await h.evaluate(`localStorage.setItem('kalimni', ${S}); 1`);
  await h.open('https://kalimni.pages.dev/', 6000); await h.sleep(2500);
  await h.evaluate(`(()=>{document.querySelector('.top-avatar').click(); return 1})()`);
  await h.sleep(1500);
  await h.evaluate(`(()=>{const m=document.querySelector('.modal'); const e=document.querySelector('.acct-email'); if(m&&e){ m.scrollTop = e.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - 160; } return 1})()`);
  await h.sleep(700);
  await h.shot('256-email.png');
  const box = await h.evaluate(`(()=>{const e=document.querySelector('.acct-email');const r=e.getBoundingClientRect();const m=document.querySelector('.modal').getBoundingClientRect();return {top:Math.round(r.top-m.top),h:Math.round(r.height),visible:r.top>=m.top&&r.bottom<=m.bottom}})()`);
  console.log('EMAILBOX', JSON.stringify(box));
} finally { await h.close(); }
