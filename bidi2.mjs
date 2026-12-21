import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1300);
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار'))?.click(); });
await p.waitForTimeout(700);
await p.evaluate(()=>{const r=[...document.querySelectorAll('.lesson-row')].find(x=>x.textContent.includes('الأرقام والسن')); r&&r.click();});
await p.waitForTimeout(1400);
let shot=null;
for (let i=0;i<14;i++){
  const state = await p.evaluate(()=>({opts:document.querySelectorAll('.modal .answer-option').length, why:document.querySelector('.modal .quiz-why')?.textContent||'', note:document.querySelector('.modal .ex-note')?.textContent||'', btn:[...document.querySelectorAll('.modal .primary-btn')].map(b=>b.textContent.trim()).slice(0,2)}));
  if (state.opts>0) {
    await p.evaluate(()=>{const o=document.querySelectorAll('.modal .answer-option'); o[0]&&o[0].click();});
    await p.waitForTimeout(300);
    await p.evaluate(()=>{const b=[...document.querySelectorAll('.modal .primary-btn')].find(x=>/تحقّق|تأكيد/.test(x.textContent)); b&&b.click();});
    await p.waitForTimeout(700);
    const w = await p.evaluate(()=>{const e=document.querySelector('.modal .quiz-why'); return e?{dir:e.getAttribute('dir'), t:e.textContent.trim().slice(0,90)}:null;});
    if (w) { shot=w; break; }
  }
  await p.evaluate(()=>{const b=[...document.querySelectorAll('.modal .primary-btn')].find(x=>/كمّل|تحقّق|التالي|يلا/.test(x.textContent)); b&&b.click();});
  await p.waitForTimeout(500);
}
console.log(JSON.stringify(shot));
if (shot) await p.screenshot({ path:'/downloads/kalimni-design/verify-bidi-why-390.png' });
await b.close();
