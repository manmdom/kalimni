import { chromium } from 'playwright-core';
const URL='https://manmdom.github.io/kalimni/';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const out={};
for (const w of [320,360,1280]) {
  const c = await b.newContext({ viewport:{width:w,height:844}, deviceScaleFactor:1, isMobile:w<600, hasTouch:w<600, locale:'ar' });
  const p = await c.newPage();
  await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
  await p.goto(URL, { waitUntil:'networkidle' });
  await p.waitForTimeout(1500);
  out[w] = await p.evaluate(()=>{
    const lum=(c)=>{const m=c.match(/[\d.]+/g); if(!m) return null; const [r,g,b]=m.map(Number).map(v=>{v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4)}); return 0.2126*r+0.7152*g+0.0722*b;};
    const bgOf=(el)=>{let e=el; while(e){const bg=getComputedStyle(e).backgroundColor; if(bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) return bg; e=e.parentElement;} return 'rgb(255,255,255)';};
    const ratio=(el)=>{const fg=getComputedStyle(el).color, bg=bgOf(el); const a=lum(fg), b2=lum(bg); if(a==null||b2==null) return null; const L1=Math.max(a,b2), L2=Math.min(a,b2); return +((L1+0.05)/(L2+0.05)).toFixed(2);};
    // contrast on small secondary text
    const sel=['.muted','.lesson-info small','.nav-label','.sidebar-promo p','.stat-card small','.card-hint','.lesson-meta','.offline-row small','.credit','footer','.eyebrow','.task-info small','.week-day'];
    const contrast=[];
    for(const s of sel){const el=document.querySelector(s); if(!el) continue; const fs=parseFloat(getComputedStyle(el).fontSize); const r=ratio(el); contrast.push({s, fs:+fs.toFixed(1), ratio:r, ok: r!==null && (r>=4.5 || (fs>=24 || (fs>=18.66 && +getComputedStyle(el).fontWeight>=700)))});}
    // aria
    const imgs=[...document.querySelectorAll('img')];
    const noAlt=imgs.filter(i=>!i.hasAttribute('alt')).length;
    const ctrls=[...document.querySelectorAll('button,a,[role="button"]')].filter(e=>e.offsetParent!==null);
    const noName=ctrls.filter(e=>{const t=(e.textContent||'').trim(); return !t && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !e.getAttribute('title') && !e.querySelector('img[alt]:not([alt=""])');}).map(e=>e.className||e.tagName).slice(0,6);
    const inputs=[...document.querySelectorAll('input:not([type="file"]):not([type="hidden"])')];
    const noLabel=inputs.filter(i=>!i.getAttribute('aria-label')&&!i.getAttribute('placeholder')&&!i.id).length;
    // overflow
    const de=document.documentElement;
    const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>0 && r.right>window.innerWidth+1;}).slice(0,8).map(e=>({cls:(e.className||'').toString().slice(0,28), right:Math.round(e.getBoundingClientRect().right), w:Math.round(e.getBoundingClientRect().width)}));
    // bidi samples
    const ar=/[\u0600-\u06FF]/, la=/[A-Za-z]/;
    const mixed=[...document.querySelectorAll('p,span,small,b,div,h1,h2,h3,button')].filter(e=>{const t=(e.textContent||'').trim(); return t.length>3 && t.length<90 && ar.test(t) && la.test(t) && e.children.length===0;});
    const bidi=mixed.slice(0,10).map(e=>({t:(e.textContent||'').trim(), dir:e.getAttribute('dir')||'', tag:e.tagName, paren:/[()]/.test(e.textContent||''), q:/[?؟]/.test(e.textContent||'')}));
    const fonts={body:getComputedStyle(document.body).fontFamily, loaded:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).slice(0,4), total:document.fonts.size};
    return {contrast, noAlt, noName, noLabel, scrollW:de.scrollWidth, clientW:de.clientWidth, over, bidi, fonts};
  });
  await c.close();
}
console.log(JSON.stringify(out,null,1).slice(0,6000));
await b.close();
