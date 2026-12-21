import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
const p = await c.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,90)));
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto('https://manmdom.github.io/kalimni/', { waitUntil:'networkidle' });
await p.waitForTimeout(1800);
const home = await p.evaluate(()=>({app:!!document.querySelector('.app'), name:document.querySelector('.profile-mini b')?.textContent, xp:document.querySelector('.top-xp')?.textContent?.trim(), sw: !!navigator.serviceWorker.controller || 'no-controller'}));
const tabs=[];
for (const t of ['مسار التعلّم','المفردات','الأنماط','الاستماع','مكتبة الفيديو']) {
  await p.evaluate((t)=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes(t))?.click(); }, t);
  await p.waitForTimeout(700);
  tabs.push([t, await p.evaluate(()=>document.querySelector('.page-content h1, .page-content h2')?.textContent?.slice(0,20)||'')]);
}
const audio = await p.evaluate(()=>{ const a=[...document.querySelectorAll('button')].find(b=>/شغّل|اسمع/.test(b.textContent)); if(!a) return 'no-button'; a.click(); return 'clicked'; });
await p.waitForTimeout(1200);
console.log(JSON.stringify({home, tabs, audio, errs}, null, 1));
await b.close();
