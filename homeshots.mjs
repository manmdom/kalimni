import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
for (const [w,h,tag] of [[360,780,'360'],[390,844,'390'],[1280,800,'1280']]) {
  for (const dark of [false,true]) {
    const c = await b.newContext({ viewport:{width:w,height:h}, deviceScaleFactor: w<500?2:1, isMobile:w<500, hasTouch:w<500 });
    const p = await c.newPage();
    await p.addInitScript((d) => { try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,goalMin:20,dark:d,level:'A1',done:['أهلاً وسهلاً']})); }catch(e){} }, dark);
    await p.goto(process.argv[2], { waitUntil:'networkidle' });
    await p.waitForTimeout(1600);
    const line = await p.evaluate(() => document.querySelector('.hx-bubble')?.textContent || '');
    if (w===390 && !dark) console.log('bubble:', line);
    await p.screenshot({ path: `/downloads/kalimni-design/final-${tag}-${dark?'dark':'light'}-home.png` });
    await c.close();
  }
}
await b.close();
