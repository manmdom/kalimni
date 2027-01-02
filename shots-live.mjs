import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const OUT='/downloads/ai-tools-live'; fs.mkdirSync(OUT,{recursive:true});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p=await b.newPage();
await p.setViewport({width:430,height:932,deviceScaleFactor:2,isMobile:true,hasTouch:true});
p.on('pageerror',e=>console.log('[err]',String(e).slice(0,160)));
await p.evaluateOnNewDocument(()=>{localStorage.setItem('kalimni',JSON.stringify({name:'محمد',xp:120,streak:3,done:[],level:'A2'}))});
await p.goto('http://127.0.0.1:3111/kalimni/#/tools',{waitUntil:'networkidle2',timeout:60000});
await p.waitForFunction(()=>document.body.innerText.includes('أدوات الذكاء'),{timeout:30000});
await sleep(700);

await p.click('#ai-situation');
await p.type('#ai-situation','وصلت مطار اسطنبول وما لقيتش الشنطة',{delay:5});
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('ولّد الدرس'));b&&b.click()});
await p.waitForSelector('.ai-result-title, .ai-refusal',{timeout:60000});
await sleep(500);
await p.screenshot({path:`${OUT}/20-live-lesson.png`});
console.log('lesson:', await p.evaluate(()=>{const t=document.querySelector('.ai-result-title');return t?t.textContent:'REFUSAL'}));

// camera
await p.evaluate(()=>{const t=[...document.querySelectorAll('.ai-tab')].find(x=>x.textContent.includes('كاميرا'));t&&t.click()});
await sleep(500);
const f=await p.$('input[type=file]'); await f.uploadFile('/tmp/cup.jpg');
await p.waitForSelector('.ai-shot img',{timeout:20000});
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('شنو هذا بالإنجليزي'));b&&b.click()});
await p.waitForSelector('.ai-cam-word, .ai-refusal',{timeout:60000});
await p.evaluate(()=>window.scrollTo(0,0));
await sleep(400);
await p.screenshot({path:`${OUT}/21-live-camera.png`});
console.log('camera:', await p.evaluate(()=>{const t=document.querySelector('.ai-cam-word b');return t?t.textContent:'REFUSAL'}));

// hang
await p.evaluate(()=>{const t=[...document.querySelectorAll('.ai-tab')].find(x=>x.textContent.includes('محادثة'));t&&t.click()});
await sleep(500);
await p.evaluate(()=>{const c=[...document.querySelectorAll('.ai-chips .chip')].find(x=>x.textContent.includes('المقهى'));c&&c.click()});
await p.waitForSelector('.ai-msg.them:not(.ai-typing)',{timeout:60000});
await sleep(900);
await p.click('.ai-compose input');
await p.type('.ai-compose input','Can I get a flat white please',{delay:8});
await p.keyboard.press('Enter');
try { await p.waitForFunction(()=>document.querySelectorAll('.ai-msg.them:not(.ai-typing)').length>=2,{timeout:60000}); } catch { console.log('second turn slow'); }
await p.waitForFunction(()=>!document.querySelector('.ai-typing'),{timeout:60000});
await p.evaluate(()=>{const ph=document.querySelector('.ai-phrase');ph&&ph.click()});
await sleep(600);
await p.screenshot({path:`${OUT}/22-live-hang.png`});
console.log('hang msgs:', await p.evaluate(()=>document.querySelectorAll('.ai-msg').length));
await b.close(); console.log('done');
