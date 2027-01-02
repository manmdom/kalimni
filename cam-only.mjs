import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p=await b.newPage();
await p.setViewport({width:430,height:932,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.evaluateOnNewDocument(()=>{localStorage.setItem('kalimni',JSON.stringify({name:'محمد',xp:120,streak:3,done:[],level:'A2'}))});
await p.goto('http://127.0.0.1:3111/kalimni/#/tools',{waitUntil:'networkidle2',timeout:60000});
await p.waitForFunction(()=>document.body.innerText.includes('أدوات الذكاء'),{timeout:30000});
await sleep(600);
await p.evaluate(()=>{const t=[...document.querySelectorAll('.ai-tab')].find(x=>x.textContent.includes('كاميرا'));t&&t.click()});
await sleep(500);
const f=await p.$('input[type=file]'); await f.uploadFile('/tmp/cup.jpg');
await p.waitForSelector('.ai-shot img',{timeout:20000});
const t0=Date.now();
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('شنو هذا بالإنجليزي'));b&&b.click()});
try { await p.waitForSelector('.ai-cam-word, .ai-refusal, .ai-error',{timeout:45000}); } catch(e) { console.log('timeout'); }
console.log('ms', Date.now()-t0);
console.log('state:', await p.evaluate(()=>{
  const w=document.querySelector('.ai-cam-word b'); const r=document.querySelector('.ai-refusal'); const e=document.querySelector('.ai-error');
  return {word:w?w.textContent:null, refusal: r?r.innerText.slice(0,80):null, error: e?e.innerText:null};
}));
await p.evaluate(()=>window.scrollTo(0,0));
await sleep(400);
await p.screenshot({path:'/downloads/ai-tools-live/21-live-camera.png'});
await b.close();
