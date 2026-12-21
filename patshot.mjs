import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1500);
// fake system navigation bar: 48px of the webview the user cannot see
await p.addStyleTag({ content: 'body::after{content:"";position:fixed;left:0;right:0;bottom:0;height:48px;background:#000;z-index:99999;pointer-events:none}' });
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('الأنماط'))?.click(); });
await p.waitForTimeout(1200);
const info = await p.evaluate(()=>{
  window.scrollTo(0, document.body.scrollHeight);
  const pick = (sel)=>{const e=document.querySelector(sel); if(!e) return null; const r=e.getBoundingClientRect(); return {sel, top:Math.round(r.top), bottom:Math.round(r.bottom)};};
  return { vh: window.innerHeight, scrollY: Math.round(window.scrollY), docH: document.body.scrollHeight,
    rows: ['.review-actions','.note-box','.page-content','.app'].map(pick),
    lastInPage: (()=>{const pc=document.querySelector('.page-content'); const kids=[...pc.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().height>0); const last=kids[kids.length-1]; const r=last.getBoundingClientRect(); return {cls:last.className, bottom:Math.round(r.bottom)};})() };
});
console.log(JSON.stringify(info, null, 1));
await p.waitForTimeout(300);
await p.screenshot({ path:'/downloads/kalimni-design/patterns-bottom-390.png' });
await b.close();
