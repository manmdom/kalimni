import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args: ['--no-sandbox','--disable-gpu'] });
const out = {};
for (const [w,h,tag] of [[390,844,'390'],[1280,800,'1280']]) {
  const c = await b.newContext({ viewport:{width:w,height:h}, deviceScaleFactor: w<500?2:1, isMobile: w<500, hasTouch: w<500 });
  const p = await c.newPage();
  await p.addInitScript(() => { try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:120,streak:3,goalMin:20})); }catch(e){} });
  await p.goto(process.argv[2], { waitUntil:'networkidle' });
  await p.waitForTimeout(1000);
  await p.evaluate(() => { const n=[...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار')); n&&n.click(); });
  await p.waitForTimeout(1000);
  await p.evaluate(() => { const r=document.querySelector('.lesson-row'); r&&r.click(); });
  await p.waitForTimeout(2200);
  out[tag] = await p.evaluate(() => {
    const top = document.querySelector('.lesson-modal .lesson-modal-top');
    if(!top) return {none:true};
    const tag = top.querySelector('.tag').getBoundingClientRect();
    const chip = top.querySelector('.pdf-chip');
    const cnt = top.querySelector('.lesson-top-end > span[dir="ltr"]');
    const c = chip?chip.getBoundingClientRect():null, k=cnt?cnt.getBoundingClientRect():null;
    const tr = top.getBoundingClientRect();
    return {
      rowH: Math.round(tr.height),
      tagRight: Math.round(tr.right - tag.right),
      chip: c?{w:Math.round(c.width),h:Math.round(c.height)}:null,
      counter: k?{w:Math.round(k.width),h:Math.round(k.height)}:null,
      chipGapToCounter: (c&&k)?Math.round(Math.abs(k.right - c.left)):null,
      overlap: (c&&k)?(c.right > k.left + 1 && k.right > c.left + 1):null,
      wraps: tr.height > 40,
    };
  });
  await p.screenshot({ path: '/downloads/kalimni-design/round6-'+tag+'-lesson.png', clip: { x:0, y:0, width:w, height: Math.min(h, 520) } });
  await c.close();
}
await b.close();
console.log(JSON.stringify(out,null,1));
