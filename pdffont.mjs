import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:900,height:1200}, deviceScaleFactor:1 });
const p = await c.newPage();
await p.goto(process.argv[2], { waitUntil:'networkidle' });
const res = await p.evaluate(async () => {
  const mod = await import('/pdfjs/pdf.min.mjs');
  const pdfjs = mod.default || mod;
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
  const out = {};
  async function shot(opts, id) {
    try {
      const doc = await pdfjs.getDocument(Object.assign({ url: '/pdf/test.pdf' }, opts)).promise;
      const page = await doc.getPage(1);
      const vp = page.getViewport({ scale: 1.2 });
      const cv = document.createElement('canvas');
      cv.width = vp.width; cv.height = 420; cv.id = id;
      cv.style.display='block'; cv.style.marginBottom='8px'; cv.style.border='1px solid #ccc';
      document.body.appendChild(cv);
      const ctx = cv.getContext('2d');
      ctx.fillStyle='#fff'; ctx.fillRect(0,0,cv.width,cv.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      out[id] = 'ok';
    } catch (e) { out[id] = 'ERR ' + (e && e.message); }
  }
  await shot({}, 'a');
  await shot({ useSystemFonts: false }, 'b');
  await shot({ disableFontFace: true }, 'c');
  return out;
});
console.log(JSON.stringify(res));
await p.waitForTimeout(500);
await p.screenshot({ path:'/downloads/kalimni-design/pdffonts.png', fullPage:false });
await b.close();
