import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1600);
for (const t of ['الرئيسية','مسار التعلّم','المفردات','الأنماط','الاستماع','المحادثة','مكتبة الفيديو','إنجازاتك']) {
  await p.evaluate((t)=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes(t))?.click(); }, t);
  await p.waitForTimeout(650);
  const r = await p.evaluate(()=>{
    window.scrollTo(0, document.body.scrollHeight);
    const vh=window.innerHeight, floor=vh-52;
    const els=[...document.querySelectorAll('.page-content button,.page-content a,.page-content input,.page-content .note-box,.page-content .review-actions')].filter(e=>e.getBoundingClientRect().height>0);
    let worst=-1, cls='';
    for(const e of els){const bb=e.getBoundingClientRect().bottom; if(bb>worst){worst=bb;cls=(e.className||'').toString().slice(0,22)}}
    return {vh, floor, worst: Math.round(worst), cls};
  });
  console.log(`${t.padEnd(14)} worst=${r.worst} floor=${r.floor} ${r.worst<=r.floor?'OK':'CUT'}  (${r.cls})`);
}
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('الأنماط'))?.click(); });
await p.waitForTimeout(600);
await p.evaluate(()=>{window.scrollTo(0,document.body.scrollHeight)});
await p.addStyleTag({content:'body::after{content:"";position:fixed;left:0;right:0;bottom:0;height:52px;background:#000000cc;z-index:99999;pointer-events:none}'});
await p.waitForTimeout(200);
await p.screenshot({ path:'/downloads/kalimni-design/patterns-safe-390.png' });
await b.close();
