import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,goalMin:20,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1800);
const m = await p.evaluate(() => {
  window.scrollTo(0, document.body.scrollHeight);
  const f = document.querySelector('footer');
  const card = [...document.querySelectorAll('.continue-card')].pop();
  return { scrollH: document.body.scrollHeight, footerBottomGap: f ? Math.round(window.innerHeight - f.getBoundingClientRect().bottom) : null };
});
await p.waitForTimeout(400);
await p.screenshot({ path: '/downloads/kalimni-design/safe-390-bottom.png' });
console.log(JSON.stringify(m));
await b.close();
