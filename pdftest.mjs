import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
const logs=[]; p.on('console', m=>logs.push(m.type()+': '+m.text().slice(0,120)));
p.on('pageerror', e=>logs.push('PAGEERROR: '+String(e).slice(0,140)));
await p.goto(process.argv[2] + 'pdfviewer/index.html?f=%2Fpdf%2Ftest.pdf&t=' + encodeURIComponent('الحروف: اسم وصوت'), { waitUntil:'networkidle' });
await p.waitForTimeout(6000);
const r = await p.evaluate(() => ({
  canvases: document.querySelectorAll('.pdfview-page canvas').length,
  pages: document.querySelectorAll('.pdfview-page').length,
  status: document.querySelector('.pdfview-status')?.textContent||'',
  fail: document.querySelector('.pdfview-fail')?.textContent?.slice(0,80)||'',
  barTitle: document.querySelector('.pdfview-bar b')?.textContent||'',
}));
console.log(JSON.stringify(r), JSON.stringify(logs.filter(l=>!l.startsWith('log:')).slice(0,6)));
await p.screenshot({ path:'/downloads/kalimni-design/pdfview-390.png' });
await b.close();
