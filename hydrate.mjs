import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
for (const withData of [false,true]) {
  const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
  const p = await c.newPage();
  const errs=[];
  p.on('console', m => { if(m.type()==='error') errs.push(m.text().slice(0,160)); });
  p.on('pageerror', e => errs.push('PAGEERROR: '+String(e).slice(0,160)));
  if (withData) await p.addInitScript(() => { try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,goalMin:20,level:'A1',done:['أهلاً وسهلاً'],dark:false})); }catch(e){} });
  await p.goto(process.argv[2], { waitUntil:'networkidle' });
  await p.waitForTimeout(2200);
  const state = await p.evaluate(() => ({ app: !!document.querySelector('.app'), greet: document.querySelector('.hx-greet h1')?.textContent||'', xp: document.querySelector('.top-xp')?.textContent||'', bodyLen: document.body.innerHTML.length }));
  console.log(JSON.stringify({withData, state, errs}));
  await p.screenshot({ path: `/downloads/kalimni-design/hydrate-${withData?'data':'clean'}-390.png` });
  await c.close();
}
await b.close();
