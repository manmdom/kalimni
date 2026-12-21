import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
const p = await c.newPage();
await p.goto('https://manmdom.github.io/kalimni/', { waitUntil:'networkidle' });
await p.waitForTimeout(1200);
const r = await p.evaluate(()=>{
  const S1='صح: thirteen = 13 (teen)، thirty = 30 (ty).';
  const S2='الجملة كاملة: «That is a car» — تلك عربية (بعيدة).';
  const host=document.createElement('div');
  host.style.cssText='position:fixed;left:0;top:0;width:390px;background:#fff;z-index:99999;padding:10px;font-family:"IBM Plex Sans Arabic",Arial,sans-serif';
  host.innerHTML='<p class="ex-note" style="font-size:12px;margin:6px 0">'+S1+'</p>'+
                 '<p class="ex-note" style="font-size:12px;margin:6px 0" dir="auto">'+S1+'</p>'+
                 '<p class="ex-note" style="font-size:12px;margin:6px 0">'+S2+'</p>';
  document.body.appendChild(host);
  // where does the final full stop land? compare its x with the paragraph box
  const measure=(el)=>{ const t=el.firstChild; const rng=document.createRange(); rng.setStart(t, t.length-1); rng.setEnd(t, t.length); const r=rng.getBoundingClientRect(); const box=el.getBoundingClientRect(); return {dotX:Math.round(r.left), boxLeft:Math.round(box.left), boxRight:Math.round(box.right), side: (r.left - box.left) < (box.right - r.left) ? 'left(نهاية RTL)' : 'right'}; };
  const ps=[...host.querySelectorAll('p')];
  return ps.map(el=>({text:el.textContent.slice(0,40), dir: el.getAttribute('dir')||'rtl(inherited)', ...measure(el)}));
});
console.log(JSON.stringify(r,null,1));
await p.screenshot({ path:'/downloads/kalimni-design/audit-bidi-test.png', clip:{x:0,y:0,width:390,height:200} });
await b.close();
