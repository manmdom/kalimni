import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const p = await c.newPage();
await p.addInitScript(()=>{
  try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){}
  window.__files = ['lesson-a.mp4'];
  window.Capacitor = {
    isNativePlatform: () => true,
    convertFileSrc: (u)=>u,
    Plugins: {
      Filesystem: {
        mkdir: async ()=>({}),
        readdir: async ({path}) => ({ files: window.__files.map(n=>({name:n})) }),
        getUri: async ({path}) => ({ uri: 'file:///data/user/0/io.github.manmdom.kalimni/files/' + path }),
        writeFile: async ()=>({}),
        deleteFile: async ()=>({}),
        downloadFile: async ({path}) => ({ path })
      }
    }
  };
});
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(2000);
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('مكتبة الفيديو'))?.click(); });
await p.waitForTimeout(1200);
const read = () => p.evaluate(()=>[...document.querySelectorAll('.offline-row small')].slice(0,3).map(e=>({t:e.textContent, red:e.className.includes('offline-msg')})));
const before = await read();
// the three downloads land on disk
await p.evaluate(()=>{ window.__files=['lesson-a.mp4','lesson-b.mp4','lesson-c.mp4']; });
// opening the library recounts from the folder
await p.evaluate(()=>{ document.querySelector('.top-avatar')?.click(); });
await p.waitForTimeout(600);
await p.evaluate(()=>{ [...document.querySelectorAll('.modal .text-button')].find(b=>b.textContent.includes('المحمّل'))?.click(); });
await p.waitForTimeout(1200);
const libText = await p.evaluate(()=>document.querySelector('.offline-sheet .muted')?.textContent||'');
await p.evaluate(()=>document.querySelector('.modal-close')?.click());
await p.waitForTimeout(500);
const after = await read();
console.log(JSON.stringify({before, libText, after}, null, 1));
await p.screenshot({ path:'/downloads/kalimni-design/offline-counter-390.png' });
await b.close();
