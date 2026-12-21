import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1400);
const base = await p.evaluate(()=>{
  const lum=(c)=>{const m=c.match(/[\d.]+/g); const [r,g,b]=m.map(Number).map(v=>{v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4)}); return 0.2126*r+0.7152*g+0.0722*b;};
  const bgOf=(el)=>{let e=el; while(e){const bg=getComputedStyle(e).backgroundColor; if(bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) return bg; e=e.parentElement;} return 'rgb(255,255,255)';};
  const ratio=(el)=>{const a=lum(getComputedStyle(el).color), b2=lum(bgOf(el)); const L1=Math.max(a,b2), L2=Math.min(a,b2); return +((L1+0.05)/(L2+0.05)).toFixed(2);};
  const promo=document.querySelector('.sidebar-promo p'), credit=document.querySelector('.credit');
  return {promo: promo?{color:getComputedStyle(promo).color, ratio:ratio(promo)}:'MISSING', credit: credit?{color:getComputedStyle(credit).color, ratio:ratio(credit)}:'MISSING',
          closeMenu:document.querySelector('.close-menu')?.getAttribute('aria-label'),
          toast:document.querySelector('.toast')?.getAttribute('role')||'(not open)'};
});
// reach the numbers lesson
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار'))?.click(); });
await p.waitForTimeout(700);
const titles = await p.evaluate(()=>[...document.querySelectorAll('.lesson-row')].map(r=>r.textContent.slice(0,24)).slice(0,12));
console.log('rows', JSON.stringify(titles));
let opened=false;
for (const t of ['من 13 للمية','الأرقام','من صفر لاثنعش']) {
  opened = await p.evaluate((t)=>{const r=[...document.querySelectorAll('.lesson-row')].find(x=>x.textContent.includes(t)); if(r){r.click(); return true;} return false;}, t);
  if(opened) break;
}
await p.waitForTimeout(1500);
const note = await p.evaluate(()=>{const e=document.querySelector('.modal .ex-note'); return e?{dir:e.getAttribute('dir'), t:e.textContent.slice(0,70)}:null;});
console.log(JSON.stringify({base, opened, note}));
if (note) await p.screenshot({ path:'/downloads/kalimni-design/verify-note-390.png' });
await b.close();
