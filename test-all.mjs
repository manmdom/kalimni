import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const OUT='/downloads/ai-tools2'; fs.mkdirSync(OUT,{recursive:true});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p=await b.newPage();
await p.setViewport({width:430,height:932,deviceScaleFactor:2,isMobile:true,hasTouch:true});
p.on('pageerror',e=>console.log('[err]',String(e).slice(0,200)));
p.on('console',m=>{const t=m.text(); if(/error/i.test(t)) console.log('[c]',t.slice(0,160));});
await p.evaluateOnNewDocument(()=>{localStorage.setItem('kalimni',JSON.stringify({name:'محمد',xp:120,streak:3,done:[],level:'A2'}))});
await p.goto('http://127.0.0.1:3111/kalimni/#/tools',{waitUntil:'networkidle2',timeout:45000});
await p.waitForFunction(()=>document.body.innerText.includes('أدوات الذكاء'),{timeout:30000});
await sleep(800);

// 1. normal lesson
await p.click('#ai-situation');
await p.type('#ai-situation','وصلت مطار اسطنبول وما لقيتش الشنطة',{delay:5});
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('ولّد الدرس'));b&&b.click()});
await p.waitForSelector('.ai-result-title',{timeout:20000});
await sleep(400);
await p.screenshot({path:`${OUT}/10-lesson-real.png`});
console.log('lesson ok:', await p.evaluate(()=>document.querySelector('.ai-result-title').textContent));

// 2. off-topic → refusal
await p.evaluate(()=>{const t=document.querySelector('#ai-situation'); t.value=''; t.dispatchEvent(new Event('input',{bubbles:true}))});
await p.evaluate(()=>{const t=document.querySelector('#ai-situation'); const set=Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,'value').set; set.call(t,'اكتبلي كود بايثون يقرأ ملف'); t.dispatchEvent(new Event('input',{bubbles:true}))});
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('ولّد الدرس'));b&&b.click()});
await p.waitForSelector('.ai-refusal',{timeout:20000});
await sleep(300);
await p.evaluate(()=>window.scrollTo(0,0));
await p.screenshot({path:`${OUT}/11-refusal.png`});
console.log('refusal ok:', await p.evaluate(()=>document.querySelector('.ai-refusal b').textContent));

// 3. camera
await p.evaluate(()=>{const t=[...document.querySelectorAll('.ai-tab')].find(x=>x.textContent.includes('كاميرا'));t&&t.click()});
await sleep(400);
const f=await p.$('input[type=file]'); await f.uploadFile('/tmp/cup.jpg');
await p.waitForSelector('.ai-shot img',{timeout:15000});
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('شنو هذا بالإنجليزي'));b&&b.click()});
await p.waitForSelector('.ai-cam-word',{timeout:20000});
await p.evaluate(()=>window.scrollTo(0,0));
await sleep(300);
await p.screenshot({path:`${OUT}/12-camera-real.png`});
console.log('camera ok:', await p.evaluate(()=>document.querySelector('.ai-cam-word b').textContent));

// 4. hang
await p.evaluate(()=>{const t=[...document.querySelectorAll('.ai-tab')].find(x=>x.textContent.includes('محادثة'));t&&t.click()});
await sleep(400);
await p.evaluate(()=>{const c=[...document.querySelectorAll('.ai-chips .chip')].find(x=>x.textContent.includes('المقهى'));c&&c.click()});
await p.waitForSelector('.ai-msg.them:not(.ai-typing)',{timeout:20000});
await sleep(700);
await p.click('.ai-compose input');
await p.type('.ai-compose input','Can I get a flat white please',{delay:8});
await p.keyboard.press('Enter');
await p.waitForFunction(()=>document.querySelectorAll('.ai-msg.them:not(.ai-typing)').length>=2,{timeout:20000});
await p.waitForFunction(()=>!document.querySelector('.ai-typing'),{timeout:20000});
await p.evaluate(()=>{const ph=document.querySelector('.ai-phrase');ph&&ph.click()});
await sleep(500);
await p.screenshot({path:`${OUT}/13-hang-real.png`});
console.log('hang msgs:', await p.evaluate(()=>document.querySelectorAll('.ai-msg').length));
await b.close();
console.log('done');
