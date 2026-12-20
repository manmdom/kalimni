import { chromium } from '/tmp/kalimni/node_modules/playwright-core/index.mjs';
const BASE='https://manmdom.github.io/kalimni/';
const issues=[];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar'});
const p=await ctx.newPage();
p.on('pageerror',e=>issues.push('offline pageerror: '+e.message.slice(0,100)));
p.on('requestfailed',r=>{if(!r.url().includes('/audio/'))issues.push('offline requestfailed: '+r.url().replace(BASE,'/').slice(0,70))});
await p.goto(BASE,{waitUntil:'networkidle'});
await p.waitForTimeout(1500);
const sw=await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return r&&r.active?r.scope:'none'});
console.log('sw scope:',sw);
// warm: open every tab once online so each is visited (pages are one SPA, but check assets)
await ctx.setOffline(true);
const res=await p.reload({waitUntil:'domcontentloaded'}).catch(e=>({err:e.message}));
await p.waitForTimeout(1200);
console.log('offline reload ok:',!res?.err,'title:',await p.title());
// open menu, walk all tabs offline
const openMenu=async()=>{await p.evaluate(()=>{const m=document.querySelector('button svg.lucide-menu')?.closest('button');if(m)m.click()})};
for(const t of ['الرئيسية','مسار التعلّم','المفردات','الاستماع','المحادثة','مكتبة الفيديو','تحديد المستوى','إنجازاتي']){
  await openMenu();await p.waitForTimeout(300);
  const ok=await p.evaluate(tt=>{const els=[...document.querySelectorAll('button,a')];const el=els.find(e=>{const s=(e.textContent||'').trim();return s===tt||s.startsWith(tt)});if(el){el.click();return true}return false},t);
  await p.waitForTimeout(450);
  const len=await p.evaluate(()=>document.body.innerText.length);
  if(!ok)issues.push('offline nav missing: '+t);
  if(len<200)issues.push('offline thin page: '+t+' '+len);
  console.log('offline tab',t,'len',len);
}
// open a lesson offline
await openMenu();await p.waitForTimeout(250);
await p.evaluate(()=>{const el=[...document.querySelectorAll('button')].find(e=>(e.textContent||'').trim().startsWith('مسار التعلّم'));el&&el.click()});
await p.waitForTimeout(500);
const opened=await p.evaluate(()=>{const r=document.querySelector('.lesson-row');if(r&&!r.className.includes('locked-row')){r.click();return true}return false});
await p.waitForTimeout(600);
const lesson=await p.evaluate(()=>({modal:!!document.querySelector('.lesson-modal'),audioBtns:document.querySelectorAll('.ex-en button').length}));
console.log('offline lesson opened:',opened,JSON.stringify(lesson));
await p.screenshot({path:'/tmp/shots2/50-offline-lesson.png'});
// audio offline for an unvisited clip
const audioRes=await p.evaluate(async()=>{const a=new Audio('/kalimni/audio/zzzzzzzz.mp3');return new Promise(r=>{a.onerror=()=>r('error');a.oncanplay=()=>r('ok');a.play().catch(()=>r('play-blocked'));setTimeout(()=>r('timeout'),2500)})});
console.log('offline uncached audio:',audioRes);
console.log('ISSUES('+issues.length+'):');const seen=new Set();for(const i of issues){if(seen.has(i))continue;seen.add(i);console.log(' -',i)}
await b.close();
