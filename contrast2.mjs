import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
for (const dark of [false,true]) {
  const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
  const p = await c.newPage();
  await p.addInitScript((dark)=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1',dark})); }catch(e){} }, dark);
  await p.goto('https://manmdom.github.io/kalimni/', { waitUntil:'networkidle' });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(()=>{
    const lum=(c)=>{const m=c.match(/[\d.]+/g); if(!m) return null; const [r,g,b]=m.map(Number).map(v=>{v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4)}); return 0.2126*r+0.7152*g+0.0722*b;};
    const bgChain=(el)=>{let e=el, chain=[]; while(e){const bg=getComputedStyle(e).backgroundColor; if(bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)){chain.push((e.className||e.tagName).toString().slice(0,18)+'='+bg); break;} e=e.parentElement;} return chain[0]||'none';};
    const ratio=(fg,bg)=>{const a=lum(fg), b2=lum(bg); const L1=Math.max(a,b2), L2=Math.min(a,b2); return +((L1+0.05)/(L2+0.05)).toFixed(2);};
    const out={};
    for (const sel of ['.credit','.sidebar-promo p']) {
      const el=document.querySelector(sel);
      const fg=getComputedStyle(el).color, bg=bgChain(el);
      out[sel]={fg, bg, ratio: ratio(fg, bg.split('=')[1]||bg), bodyBg: getComputedStyle(document.body).backgroundColor, appClass: document.querySelector('.app')?.className};
    }
    return out;
  });
  console.log(dark?'DARK':'LIGHT', JSON.stringify(r,null,1));
  await c.close();
}
await b.close();
