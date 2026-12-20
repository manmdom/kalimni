import { chromium } from '/tmp/kalimni/node_modules/playwright-core/index.mjs';
const BASE=process.argv[2]||'https://manmdom.github.io/kalimni/';
const issues=[];const audio=[];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:1280,height:900},locale:'ar'});
const p=await ctx.newPage();
p.on('pageerror',e=>issues.push('pageerror: '+e.message.slice(0,120)));
p.on('console',m=>{if(m.type()==='error')issues.push('console: '+m.text().slice(0,120))});
p.on('response',r=>{if(r.url().includes('/audio/'))audio.push(r.status());else if(r.status()>=400)issues.push('http'+r.status()+': '+r.url().replace(BASE,'/').slice(0,80))});
const go=async t=>{const ok=await p.evaluate(tt=>{const els=[...document.querySelectorAll('button,a,[role=button]')];const el=els.find(e=>{const s=(e.textContent||'').trim();return s===tt||s.startsWith(tt)});if(el){el.click();return true}return false},t);await p.waitForTimeout(450);return ok};
await p.goto(BASE,{waitUntil:'networkidle'});
// vocab
await go('المفردات');
for(let i=0;i<25;i++){
  await p.evaluate(()=>{const c=document.querySelector('.flashcard');if(c)c.click()});
  await p.waitForTimeout(90);
  await p.evaluate(()=>{const b=document.querySelector('.audio-btn');if(b)b.click()});
  await p.waitForTimeout(160);
  const label=['صعبة · بكرة','عرفتها · ٣ أيام','سهلة · أسبوع'][i%3];
  const ok=await p.evaluate(l=>{const b=[...document.querySelectorAll('.review-actions button')].find(x=>(x.textContent||'').trim().startsWith(l.split(' ')[0]));if(b){b.click();return true}return false},label);
  if(!ok)issues.push('vocab review button missing: '+label);
  await p.waitForTimeout(80);
}
console.log('vocab audio requests:',audio.length,'non200:',audio.filter(s=>s!==200).length);
// listening
await go('الاستماع');
for(let i=0;i<15;i++){
  await p.evaluate(()=>{const b=document.querySelector('.play-large');if(b)b.click()});
  await p.waitForTimeout(200);
  await p.evaluate(()=>{const o=[...document.querySelectorAll('.quiz-card .answer-option')];if(o[0])o[0].click()});
  await p.waitForTimeout(150);
  const ok=await go('الجملة التالية');
  if(!ok)issues.push('listening: next button missing at '+i);
}
console.log('audio total:',audio.length,'non200:',audio.filter(s=>s!==200).length);
// dialogues
await go('المحادثة');
const n=await p.evaluate(()=>document.querySelectorAll('.scenario').length);
for(let i=0;i<n;i++){
  await p.evaluate(i=>{const s=[...document.querySelectorAll('.scenario')][i];if(s)s.click()},i);
  await p.waitForTimeout(250);
  const has=await p.evaluate(()=>!!document.querySelector('.dialogue-lines'));
  if(!has)issues.push('dialogue '+i+': no lines');
  await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').includes('جرّب دورك'));if(b)b.click()});
  await p.waitForTimeout(200);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').includes('شوف الجملة واسمعها'));if(b)b.click()});
  await p.waitForTimeout(200);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').includes('رجوع للحوار كامل'));if(b)b.click()});
  await p.waitForTimeout(120);
  await p.keyboard.press('Escape');
  await p.evaluate(()=>{const b=document.querySelector('.modal-close');if(b)b.click()});
  await p.waitForTimeout(120);
}
console.log('dialogues:',n);
// videos
await go('مكتبة الفيديو');
const v=await p.evaluate(()=>({cards:document.querySelectorAll('.video-card').length,iframes:document.querySelectorAll('iframe').length,txt:document.body.innerText.slice(0,80)}));
console.log('videos:',JSON.stringify(v));
if(v.cards===0)issues.push('video library empty');
// placement
await go('تحديد المستوى');
let q=0;
for(let i=0;i<20;i++){
  const has=await p.evaluate(()=>!!document.querySelector('.placement-card'));
  if(!has)break;
  await p.evaluate(()=>{const o=[...document.querySelectorAll('.placement-card .answer-option')];if(o[0])o[0].click()});
  await p.waitForTimeout(90);
  const ok=await go('التالي');
  if(!ok)break;
  q++;
}
const fin=await p.evaluate(()=>!!document.querySelector('.placement-result'));
console.log('placement questions answered:',q,'result shown:',fin);
if(!fin)issues.push('placement did not reach a result');
// profile + name
await go('الرئيسية');
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.className.includes('avatar')||(x.textContent||'').trim()==='ص');if(b)b.click()});
await p.waitForTimeout(300);
const hasInput=await p.$('.name-input');
if(hasInput){await p.fill('.name-input','محمد');await go('حفظ');console.log('profile name saved')}else issues.push('profile modal not found');
// dark mode all tabs
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.querySelector('svg.lucide-moon,svg.lucide-sun')||x.className.includes('theme'));if(b)b.click()});
await p.waitForTimeout(300);
const dark=await p.evaluate(()=>document.documentElement.classList.contains('dark')||document.body.classList.contains('dark')||!!document.querySelector('.app.dark'));
console.log('dark mode:',dark);
for(const t of ['الرئيسية','مسار التعلّم','المفردات','الاستماع','المحادثة','مكتبة الفيديو','تحديد المستوى','إنجازاتي']){
  const ok=await go(t);
  const len=await p.evaluate(()=>document.body.innerText.length);
  if(!ok||len<200)issues.push('dark tab problem: '+t+' '+len);
}
console.log('ISSUES('+issues.length+'):');
const seen=new Set();for(const i of issues){if(seen.has(i))continue;seen.add(i);console.log(' -',i)}
await b.close();
