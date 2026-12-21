import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
const logs=[];
p.on('console', m => logs.push(m.type()+': '+m.text().slice(0,200)));
p.on('pageerror', e => logs.push('PAGEERROR '+String(e).slice(0,150)));
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1200);
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار'))?.click(); });
await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelector('.lesson-row')?.click());
await p.waitForTimeout(1500);
await p.evaluate(()=>{ const a=document.querySelector('.pdf-chip'); a&&a.click(); });
await p.waitForTimeout(5000);
const info = await p.evaluate(async ()=>{
  const mod = await import('/pdfjs/pdf.min.mjs');
  const pdfjs = mod.default || mod;
  return { ver: pdfjs.version, fonts: document.fonts.size, dpr: window.devicePixelRatio,
           canvases: document.querySelectorAll('.pdfview-overlay canvas').length,
           faces: [...document.fonts].map(f=>f.family).slice(0,12) };
});
console.log(JSON.stringify({info, logs: logs.slice(0,25)}, null, 1));
await b.close();
