import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
for (const [tag, opts] of [['dpr1',{deviceScaleFactor:1,isMobile:false}],['dpr2',{deviceScaleFactor:2,isMobile:true}]]) {
  const c = await b.newContext({ viewport:{width:390,height:844}, ...opts });
  const p = await c.newPage();
  await p.goto('http://localhost:8414/pdftest.html', { waitUntil:'load' });
  await p.waitForFunction(()=>document.querySelectorAll('canvas[data-done]').length===3,{timeout:30000}).catch(()=>{});
  await p.waitForTimeout(600);
  const box = await p.evaluate(()=>{const c=document.querySelector('canvas');const r=c.getBoundingClientRect();return {w:c.width,h:c.height};});
  console.log(tag, JSON.stringify(box));
  await p.screenshot({ path:`/downloads/kalimni-design/pdfvar-${tag}.png`, clip:{x:0,y:0,width:390,height:700} });
  await c.close();
}
await b.close();
