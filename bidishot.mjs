import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto('https://manmdom.github.io/kalimni/', { waitUntil:'networkidle' });
await p.waitForTimeout(1200);
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار'))?.click(); });
await p.waitForTimeout(700);
const opened = await p.evaluate(()=>{
  const rows=[...document.querySelectorAll('.lesson-row')];
  const r=rows.find(x=>x.textContent.includes('من 13 للمية'));
  if(r){ r.click(); return true; } return false;
});
await p.waitForTimeout(1500);
const noteText = await p.evaluate(()=>document.querySelector('.modal .ex-note')?.textContent||'');
// answer the quiz correctly (option 1) then confirm
await p.evaluate(()=>{ const opts=[...document.querySelectorAll('.modal .answer-option')]; if(opts[1]) opts[1].click(); });
await p.waitForTimeout(400);
await p.evaluate(()=>{ const btns=[...document.querySelectorAll('.modal button')]; const c=btns.find(b=>/تحقّق|كمّل|تأكيد/.test(b.textContent)); c&&c.click(); });
await p.waitForTimeout(900);
const feedback = await p.evaluate(()=>[...document.querySelectorAll('.modal .quiz-why, .modal .answer-option')].map(e=>e.textContent.trim()).slice(0,5));
await p.screenshot({ path:'/downloads/kalimni-design/audit-bidi-390.png' });
console.log(JSON.stringify({opened, noteText: noteText.slice(0,140), feedback}, null, 1));
await b.close();
