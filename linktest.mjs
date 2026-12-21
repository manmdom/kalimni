import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
await p.addInitScript(()=>{
  try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){}
  window.__files = [];
  window.__opened = [];
  window.__saved = [];
  window.KalimniNative = {
    log:()=>{}, mediaReady:()=>false, mediaBase:()=>'', mediaState:()=>'', ensureAudio:()=>{}, uiReady:()=>{}, openOldApp:()=>{},
    loadProfile:()=>'', saveProfile:(j)=>{window.__saved.push(j)},
    openExternal:(u)=>{window.__opened.push(u)}
  };
  window.Capacitor = {
    isNativePlatform: ()=>true,
    convertFileSrc: (u)=>u,
    Plugins: { Filesystem: {
      mkdir: async()=>({}),
      readdir: async()=>({files: window.__files.map(n=>({name:n}))}),
      getUri: async({path})=>({uri:'file:///data/user/0/io.github.manmdom.kalimni/files/'+path}),
      writeFile: async()=>({}),
      deleteFile: async({path})=>{ const n=(path||'').split('/').pop(); window.__files = window.__files.filter(x=>x!==n); return {}; },
      downloadFile: async({path})=>{ const n=(path||'').split('/').pop(); window.__files.push(n); return {path}; }
    }}
  };
});
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(2000);
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مكتبة الفيديو'))?.click(); });
await p.waitForTimeout(1200);
const counter = () => p.evaluate(()=>document.querySelector('.offline-row small')?.textContent||'');
const st0 = await counter();
// 1) external link
await p.evaluate(()=>{ const a=[...document.querySelectorAll('a')].find(a=>a.textContent.includes('صفحة الدرس على VOA')); a.click(); });
await p.waitForTimeout(600);
const opened = await p.evaluate(()=>window.__opened.slice());
// 2) download then delete
await p.evaluate(()=>document.querySelector('.offline-btn')?.click());
await p.waitForTimeout(2500);
const st1 = await counter();
const savedUi = await p.evaluate(()=>({saved: !!document.querySelector('.offline-saved'), del: !!document.querySelector('.offline-del'), files: window.__files.slice()}));
await p.evaluate(()=>document.querySelector('.offline-del')?.click());
await p.waitForTimeout(2000);
const st2 = await counter();
const afterDel = await p.evaluate(()=>({btn: !!document.querySelector('.offline-btn'), files: window.__files.slice()}));
// 3) a file removed outside the app: counter follows on resume
await p.evaluate(()=>{ document.querySelector('.offline-btn')?.click(); });
await p.waitForTimeout(2500);
const st3 = await counter();
await p.evaluate(()=>{ window.__files = []; window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
await p.waitForTimeout(1500);
const st4 = await counter();
console.log(JSON.stringify({st0, opened, st1, savedUi, st2, afterDel, st3, st4}, null, 1));
await b.close();
