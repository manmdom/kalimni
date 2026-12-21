import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
await p.addInitScript(()=>{
  try{
    localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'}));
    localStorage.setItem('kalimni:offline', JSON.stringify({day:'2026-12-21',count:1,items:[
      {id:'pdf:a0-01',kind:'pdf',title:'الحروف: اسم وصوت',uri:'file:///data/user/0/io.github.manmdom.kalimni/files/offline/a0-01.pdf',at:1},
      {id:'video:https://example.com/v.mp4',kind:'video',title:'Lesson 21',uri:'file:///data/user/0/io.github.manmdom.kalimni/files/offline/v.mp4',at:2}
    ]}));
  }catch(e){}
  window.__files=['a0-01.pdf','v.mp4'];
  window.KalimniNative={log:()=>{},mediaReady:()=>false,mediaBase:()=>'',mediaState:()=>'',ensureAudio:()=>{},uiReady:()=>{},openOldApp:()=>{},loadProfile:()=>'',saveProfile:()=>{},openExternal:()=>{}};
  window.Capacitor={isNativePlatform:()=>true,convertFileSrc:(u)=>u,Plugins:{Filesystem:{mkdir:async()=>({}),readdir:async()=>({files:window.__files.map(n=>({name:n}))}),getUri:async({path})=>({uri:'file:///data/user/0/io.github.manmdom.kalimni/files/'+path}),writeFile:async()=>({}),deleteFile:async()=>({}),downloadFile:async({path})=>({path})}}};
});
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(2000);
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مسار'))?.click(); });
await p.waitForTimeout(900);
await p.evaluate(()=>document.querySelector('.lesson-row')?.click());
await p.waitForTimeout(1200);
const top = await p.evaluate(()=>({chip: document.querySelector('.lesson-top-end .pdf-chip')?.textContent, del: !!document.querySelector('.pdf-del'), delBox: (()=>{const e=document.querySelector('.pdf-del'); if(!e) return null; const r=e.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height)}})()}));
console.log('lesson', JSON.stringify(top));
await p.screenshot({ path:'/downloads/kalimni-design/pdf-del-390.png', clip:{x:0,y:0,width:390,height:320} });
await p.evaluate(()=>document.querySelector('.modal-close')?.click());
await p.waitForTimeout(500);
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مكتبة الفيديو'))?.click(); });
await p.waitForTimeout(1200);
const v = await p.evaluate(()=>({saved:!!document.querySelector('.offline-saved'), del:!!document.querySelector('.offline-del'), counter:document.querySelector('.offline-row small')?.textContent}));
console.log('video', JSON.stringify(v));
await p.screenshot({ path:'/downloads/kalimni-design/video-del-390.png', clip:{x:0,y:0,width:390,height:844} });
await b.close();
