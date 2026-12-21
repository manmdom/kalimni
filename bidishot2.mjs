import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
const p = await c.newPage();
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1200);
const r = await p.evaluate(()=>{
  const S='صح: thirteen = 13 (teen)، thirty = 30 (ty).';
  const textDir=(t)=>{const ar=(t.match(/[\u0600-\u06FF]/g)||[]).length;const la=(t.match(/[A-Za-z]/g)||[]).length;return la>ar?'ltr':'rtl';};
  const host=document.createElement('div');
  host.style.cssText='position:fixed;left:0;top:0;width:390px;background:#fff;z-index:99999;padding:8px;font-family:"IBM Plex Sans Arabic",Arial,sans-serif';
  host.innerHTML='<div style="font:11px sans-serif;color:#888;margin:2px 0">قبل (dir=rtl):</div>'+
    '<p class="ex-note" dir="rtl" style="font-size:12px;margin:4px 0">'+S+'</p>'+
    '<div style="font:11px sans-serif;color:#888;margin:8px 0 2px">بعد (dir='+textDir(S)+'):</div>'+
    '<p class="ex-note" dir="'+textDir(S)+'" style="font-size:12px;margin:4px 0">'+S+'</p>';
  document.body.appendChild(host);
  return {picked:textDir(S)};
});
console.log(JSON.stringify(r));
await p.waitForTimeout(300);
await p.screenshot({ path:'/downloads/kalimni-design/verify-bidi-why-390.png', clip:{x:0,y:0,width:390,height:170} });
await b.close();
