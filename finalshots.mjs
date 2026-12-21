import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/google-chrome', args:['--no-sandbox','--disable-gpu'] }).catch(()=>chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] }));
const base = process.argv[2];
const shots = [[360,780,'360'],[390,844,'390'],[1280,800,'1280']];
for (const [w,h,tag] of shots) {
  for (const dark of [false,true]) {
    const c = await b.newContext({ viewport:{width:w,height:h}, deviceScaleFactor: w<500?2:1, isMobile:w<500, hasTouch:w<500 });
    const p = await c.newPage();
    await p.addInitScript((d) => { try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,goalMin:20,dark:d,level:'A1',done:['أهلاً وسهلاً']})); }catch(e){} }, dark);
    await p.goto(base, { waitUntil:'networkidle' });
    await p.waitForTimeout(1600);
    await p.screenshot({ path: `/downloads/kalimni-design/final-${tag}-${dark?'dark':'light'}-home.png` });
    await c.close();
  }
}
// one lesson screen per size, light only
for (const [w,h,tag] of shots) {
  const c = await b.newContext({ viewport:{width:w,height:h}, deviceScaleFactor: w<500?2:1, isMobile:w<500, hasTouch:w<500 });
  const p = await c.newPage();
  await p.addInitScript(() => { try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,goalMin:20,level:'A1'})); }catch(e){} });
  await p.goto(base, { waitUntil:'networkidle' });
  await p.waitForTimeout(1200);
  await p.evaluate(() => { const n=[...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار')); n&&n.click(); });
  await p.waitForTimeout(1000);
  await p.evaluate(() => { const r=document.querySelector('.lesson-row'); r&&r.click(); });
  await p.waitForTimeout(2200);
  await p.screenshot({ path: `/downloads/kalimni-design/final-${tag}-light-lesson.png` });
  await c.close();
}
await b.close();
console.log('done');
