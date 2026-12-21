import { chromium } from 'playwright-core';
const PROFILE = JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1',done:['الحروف: اسم وصوت'],hw:{},learned:['hello'],dark:false,goalMin:20});
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
async function run(tag, {ls, backup}) {
  const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
  const p = await c.newPage();
  await p.addInitScript(({ls, backup})=>{
    if(ls) localStorage.setItem('kalimni', ls);
    window.__saved = [];
    window.KalimniNative = {
      log: ()=>{}, mediaReady:()=>false, mediaBase:()=>'', mediaState:()=>'',
      ensureAudio:()=>{}, uiReady:()=>{}, openOldApp:()=>{},
      loadProfile: ()=>backup||'',
      saveProfile: (j)=>{ window.__saved.push(j); }
    };
  }, {ls, backup});
  await p.goto(process.argv[2], { waitUntil:'networkidle' });
  await p.waitForTimeout(2200);
  const r = await p.evaluate(()=>({
    nameGate: !!document.querySelector('.name-gate .name-gate-card input'),
    importGate: [...document.querySelectorAll('.name-gate h1')].map(h=>h.textContent),
    who: document.querySelector('.profile-mini b')?.textContent||'',
    xp: document.querySelector('.top-xp')?.textContent?.trim()||'',
    ls: (localStorage.getItem('kalimni')||'').slice(0,60),
    savedCount: (window.__saved||[]).length,
    savedHasName: (window.__saved||[]).some(j=>j.includes('محمد'))
  }));
  console.log(tag, JSON.stringify(r));
  await c.close();
}
await run('A_restore   ', {ls:null, backup:PROFILE});
await run('B_keeps     ', {ls:PROFILE, backup:PROFILE});
await run('C_fresh     ', {ls:null, backup:''});
await b.close();
