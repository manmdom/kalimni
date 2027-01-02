import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await b.newPage();
await p.setViewport({width:430,height:932,deviceScaleFactor:1,isMobile:true,hasTouch:true});
const errs=[];
p.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await p.evaluateOnNewDocument(()=>{localStorage.setItem('kalimni',JSON.stringify({name:'محمد',xp:120,streak:3,done:[],level:'A2'}))});
for (const [hash,expect] of [['','الرئيسية'],['vocab','مفرداتك'],['learn','مسار التعلّم'],['dialogues','مواقف من الحياة'],['tools','أدوات الذكاء']]) {
  await p.goto('http://127.0.0.1:3114/kalimni/#'+hash,{waitUntil:'networkidle2',timeout:45000});
  await sleep(1200);
  const ok = await p.evaluate((t)=>document.body.innerText.includes(t), expect);
  console.log(hash||'(dashboard)', ok?'ok':'MISSING '+expect);
}
console.log('pageerrors:', errs.length ? errs : 'none');
await b.close();
