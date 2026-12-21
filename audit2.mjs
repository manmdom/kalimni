import { chromium } from 'playwright-core';
const URL='https://manmdom.github.io/kalimni/';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
for (const w of [320,360]) {
  const c = await b.newContext({ viewport:{width:w,height:844}, deviceScaleFactor:1, isMobile:true, hasTouch:true, locale:'ar' });
  const p = await c.newPage();
  await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
  await p.goto(URL, { waitUntil:'networkidle' });
  await p.waitForTimeout(1200);
  const r = await p.evaluate(()=>{
    const lum=(c)=>{const m=c.match(/[\d.]+/g); if(!m) return null; const [r,g,b]=m.map(Number).map(v=>{v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4)}); return 0.2126*r+0.7152*g+0.0722*b;};
    const bgOf=(el)=>{let e=el; while(e){const bg=getComputedStyle(e).backgroundColor; if(bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) return bg; e=e.parentElement;} return 'rgb(255,255,255)';};
    const ratio=(el)=>{const a=lum(getComputedStyle(el).color), b2=lum(bgOf(el)); const L1=Math.max(a,b2), L2=Math.min(a,b2); return +((L1+0.05)/(L2+0.05)).toFixed(2);};
    const sel=['.muted','.lesson-info small','.nav-label','.sidebar-promo p','.stat-card small','.card-hint','.lesson-meta','.credit','footer','.eyebrow','.task-info small','.week-day','.tag','.progress-label'];
    const bad=[]; for(const s of sel){const el=document.querySelector(s); if(!el) continue; const fs=parseFloat(getComputedStyle(el).fontSize); const r=ratio(el); const big = fs>=24 || (fs>=18.66 && +getComputedStyle(el).fontWeight>=700); if(r<4.5 && !big) bad.push(s+' '+r+':'+fs+'px');}
    const de=document.documentElement;
    const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>0 && (r.right>window.innerWidth+1 || r.left<-1);}).slice(0,6).map(e=>((e.className||'').toString().slice(0,24)||e.tagName)+' right='+Math.round(e.getBoundingClientRect().right)+' w='+Math.round(e.getBoundingClientRect().width));
    const imgs=[...document.querySelectorAll('img')].filter(i=>!i.hasAttribute('alt')).length;
    const ctrls=[...document.querySelectorAll('button,a,[role="button"]')].filter(e=>e.offsetParent!==null);
    const noName=ctrls.filter(e=>{const t=(e.textContent||'').trim(); return !t && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !e.getAttribute('title');}).length;
    // table/card overflow inside scroll containers
    const wide=[...document.querySelectorAll('table,.lesson-list,.stats-grid,.scenario-grid,.badges,.vocab-controls,.review-actions')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>((e.className||'').toString().slice(0,24)||e.tagName)+' scroll '+e.scrollWidth+'>'+e.clientWidth);
    return {vw:window.innerWidth, scrollW:de.scrollWidth, over, bad, imgsNoAlt:imgs, ctrlsNoName:noName, wide};
  });
  console.log(w, JSON.stringify(r));
  await c.close();
}
await b.close();
