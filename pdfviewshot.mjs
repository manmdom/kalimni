import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
await p.goto(process.argv[2] + '/pdfviewer/index.html?f=' + encodeURIComponent('/pdf/a0-01.pdf') + '&t=' + encodeURIComponent('الحروف: اسم وصوت'), { waitUntil:'networkidle' });
await p.waitForTimeout(3500);
console.log(await p.evaluate(()=>({c: document.querySelectorAll('canvas').length, fail: document.querySelector('.pdfview-fail')?.textContent?.slice(0,40)||''})));
await p.screenshot({ path:'/downloads/kalimni-design/pdfview-390.png' });
await b.close();
