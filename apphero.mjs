import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
p.on('console', m => { const t=m.text(); if(t.includes('mascot')||t.includes('KALIMNI')) console.log('CONSOLE:', t); });
await p.addInitScript(() => { try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,goalMin:20,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(2000);
const info = await p.evaluate(() => {
  const st = document.querySelector('.hx-stage');
  const img = st && st.querySelector('img.hx-poster');
  const r = st ? st.getBoundingClientRect() : null;
  return { stage: !!st, rect: r && {w:Math.round(r.width),h:Math.round(r.height)}, img: img ? {src: img.getAttribute('src'), complete: img.complete, nw: img.naturalWidth, nh: img.naturalHeight} : null, html: st ? st.innerHTML.slice(0,180) : null };
});
console.log(JSON.stringify(info));
await p.screenshot({ path: '/downloads/kalimni-design/appmode-hero-390.png', clip:{x:0,y:60,width:390,height:420} });
await b.close();
