import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
const logs=[]; p.on('console', m=>{ const t=m.text(); if(t.includes('back:')) logs.push(t); });
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1800);

// ---- 1. safe area: nothing interactive may sit within 52px of the bottom
const tabs=['الرئيسية','مسار التعلّم','المفردات','الأنماط','الاستماع','المحادثة','مكتبة الفيديو','إنجازاتك'];
const rows=[];
for (const t of tabs) {
  await p.evaluate((t)=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes(t))?.click(); }, t);
  await p.waitForTimeout(700);
  const r = await p.evaluate(()=>{
    window.scrollTo(0, document.body.scrollHeight);
    const vh=window.innerHeight, floor=vh-52;
    const els=[...document.querySelectorAll('.page-content button,.page-content a,.page-content input,.page-content .note-box')]
      .filter(e=>e.getBoundingClientRect().height>0);
    let worst=null;
    for(const e of els){const b=e.getBoundingClientRect().bottom; if(!worst||b>worst.bottom) worst={cls:(e.className||'').toString().slice(0,30), text:(e.textContent||'').trim().slice(0,18), bottom:Math.round(b)};}
    return {vh, floor, worst, nav: getComputedStyle(document.body).getPropertyValue('--kb-nav')||'(body) '+getComputedStyle(document.documentElement).getPropertyValue('--kb-nav')};
  });
  rows.push({tab:t, ...r});
}
console.log(JSON.stringify(rows.map(r=>({tab:r.tab, nav:(r.nav||'').trim(), worst:r.worst, ok: r.worst? r.worst.bottom<=r.floor : null})), null, 1));

// ---- 2. back handler
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('الأنماط'))?.click(); });
await p.waitForTimeout(600);
const b1 = await p.evaluate(()=>({has: typeof window.__kalimniBack, ret: window.__kalimniBack()}));
await p.waitForTimeout(500);
const after1 = await p.evaluate(()=>document.querySelector('.crumb b')?.textContent);
// open the PDF overlay then press back
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار'))?.click(); });
await p.waitForTimeout(700);
await p.evaluate(()=>document.querySelector('.lesson-row')?.click());
await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelector('.pdf-chip')?.click());
await p.waitForTimeout(4000);
const before = await p.evaluate(()=>({overlay: !!document.querySelector('.pdfview-overlay'), ret: window.__kalimniBack()}));
await p.waitForTimeout(600);
const afterPdf = await p.evaluate(()=>({overlay: !!document.querySelector('.pdfview-overlay'), modal: !!document.querySelector('.modal')}));
const r2 = await p.evaluate(()=>window.__kalimniBack());
await p.waitForTimeout(600);
const afterModal = await p.evaluate(()=>({overlay: !!document.querySelector('.pdfview-overlay'), modal: !!document.querySelector('.modal'), crumb: document.querySelector('.crumb b')?.textContent}));
const r3 = await p.evaluate(()=>window.__kalimniBack());
console.log(JSON.stringify({b1, after1, before, afterPdf, r2, afterModal, r3, logs}, null, 1));
await b.close();
