import { chromium } from 'playwright-core';
const URL='https://manmdom.github.io/kalimni/';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(URL, { waitUntil:'networkidle' });
await p.waitForTimeout(1400);
const meta = await p.evaluate(()=>({lang:document.documentElement.lang, dir:document.documentElement.dir||getComputedStyle(document.body).direction, toastRole: document.querySelector('.toast')?.getAttribute('role')||'none'}));
const unnamed = await p.evaluate(()=>{
  const ctrls=[...document.querySelectorAll('button,a,[role="button"]')].filter(e=>e.offsetParent!==null);
  return ctrls.filter(e=>{const t=(e.textContent||'').trim(); return !t && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !e.getAttribute('title');}).map(e=>e.outerHTML.slice(0,150));
});
const focus=[];
for(let i=0;i<7;i++){ await p.keyboard.press('Tab'); await p.waitForTimeout(120);
  focus.push(await p.evaluate(()=>{const e=document.activeElement; const cs=getComputedStyle(e); return {tag:e.tagName, cls:(e.className||'').toString().slice(0,22), outline:cs.outlineWidth+' '+cs.outlineStyle, shadow: cs.boxShadow.slice(0,18)};})); }
// open a lesson and inspect mixed-direction lines
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار'))?.click(); });
await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelector('.lesson-row')?.click());
await p.waitForTimeout(1200);
const bidi = await p.evaluate(()=>{
  const ar=/[\u0600-\u06FF]/, la=/[A-Za-z]/;
  const els=[...document.querySelectorAll('.modal *')].filter(e=>e.children.length===0 && /[()]/.test(e.textContent||'') && ar.test(e.textContent||'') && la.test(e.textContent||''));
  return els.slice(0,6).map(e=>({t:(e.textContent||'').trim().slice(0,80), cls:(e.className||'').toString().slice(0,20)}));
});
const trap = await p.evaluate(()=>{ const m=document.querySelector('.modal'); return m? {role:m.getAttribute('role'), modal:m.getAttribute('aria-modal'), label:m.getAttribute('aria-label')}:null; });
await p.screenshot({ path:'/downloads/kalimni-design/audit-lesson-390.png' });
console.log(JSON.stringify({meta, unnamed, focus, bidi, trap}, null, 1));
await b.close();
