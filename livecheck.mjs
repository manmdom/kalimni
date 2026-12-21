import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto('https://manmdom.github.io/kalimni/', { waitUntil:'networkidle' });
await p.waitForTimeout(1500);
const r = await p.evaluate(()=>{
  const lum=(c)=>{const m=c.match(/[\d.]+/g); const [r,g,b]=m.map(Number).map(v=>{v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4)}); return 0.2126*r+0.7152*g+0.0722*b;};
  const bgOf=(el)=>{let e=el; while(e){const bg=getComputedStyle(e).backgroundColor; if(bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) return bg; e=e.parentElement;} return 'rgb(255,255,255)';};
  const ratio=(el)=>{const a=lum(getComputedStyle(el).color), b2=lum(bgOf(el)); const L1=Math.max(a,b2), L2=Math.min(a,b2); return +((L1+0.05)/(L2+0.05)).toFixed(2);};
  const promo=document.querySelector('.sidebar-promo p'), credit=document.querySelector('.credit');
  return {promo: promo?ratio(promo):'MISSING', credit: credit?ratio(credit):'MISSING', closeMenu: document.querySelector('.close-menu')?.getAttribute('aria-label')||'MISSING'};
});
// trigger a toast to read its role
await p.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(x=>/غيّر المستوى|يلا نبداو|ابدأ/.test(x.textContent)); });
const toast = await p.evaluate(()=>{ const t=document.querySelector('.toast'); return t? t.getAttribute('role') : 'not-open'; });
console.log(JSON.stringify({...r, toast}));
await b.close();
