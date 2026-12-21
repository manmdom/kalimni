import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:1600}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(2500);
await p.evaluate(async ()=>{
  const mod = await import('/pdfjs/pdf.min.mjs');
  const pdfjs = mod.default || mod;
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
  const host = document.createElement('div');
  host.style.cssText='position:fixed;left:0;top:0;width:390px;z-index:99999;background:#fff';
  document.body.appendChild(host);
  const variants = [['a',{}],['b',{useSystemFonts:false}],['c',{disableFontFace:true}]];
  for (const [id,opts] of variants) {
    const doc = await pdfjs.getDocument(Object.assign({url:'/pdf/a0-01.pdf'},opts)).promise;
    const page = await doc.getPage(1);
    const vp = page.getViewport({scale:1});
    const cv = document.createElement('canvas');
    cv.width = Math.floor(vp.width); cv.height = 300; cv.style.cssText='display:block;width:390px;border-bottom:3px solid red';
    host.appendChild(cv);
    const ctx = cv.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,cv.width,cv.height);
    await page.render({canvasContext:ctx, viewport:vp}).promise;
    cv.dataset.id=id; cv.dataset.done='1';
  }
  document.title='done';
});
await p.waitForTimeout(500);
await p.screenshot({ path:'/downloads/kalimni-design/pdfinapp2.png', clip:{x:0,y:0,width:390,height:1000} });
await b.close();
