import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
const logs=[]; p.on('pageerror',e=>logs.push('PAGEERROR '+String(e).slice(0,100)));
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1200);
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار'))?.click(); });
await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelector('.lesson-row')?.click());
await p.waitForTimeout(1500);
const before = await p.evaluate(()=>({hash:location.hash, modal:!!document.querySelector('.modal')}));
await p.evaluate(()=>{ const a=document.querySelector('.lesson-modal-top .pdf-chip')||document.querySelector('.pdf-chip'); a&&a.click(); });
await p.waitForTimeout(5000);
const after = await p.evaluate(()=>({
  hash: location.hash,
  modalStill: !!document.querySelector('.modal'),
  overlay: !!document.querySelector('.pdfview-overlay'),
  canvases: document.querySelectorAll('.pdfview-overlay canvas').length,
  fail: document.querySelector('.pdfview-overlay .pdfview-fail')?.textContent?.slice(0,60)||'',
  title: document.querySelector('.pdfview-overlay .pdfview-bar b')?.textContent||''
}));
console.log(JSON.stringify({before, after, logs}));
await p.screenshot({ path:'/downloads/kalimni-design/pdf-overlay-390.png' });
await b.close();
