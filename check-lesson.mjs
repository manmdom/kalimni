import { chromium } from '/tmp/kalimni/node_modules/playwright-core/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:1280,height:900},locale:'ar'});
const p=await ctx.newPage();
await p.goto('https://manmdom.github.io/kalimni/',{waitUntil:'networkidle'});
// complete A0 by seeding storage instead of clicking
await p.evaluate(()=>{const d={xp:125,done:['الأبجدية الإنجليزية','أهلاً وسهلاً','من أنا؟','الأرقام والألوان','في المقهى'],name:'محمد',streak:1,level:'A0',levelDone:['A0'],goalMin:20,dailyMin:20,dailyDay:new Date().getFullYear()+'-'+(new Date().getMonth()+1)+'-'+new Date().getDate()};localStorage.setItem('kalimni',JSON.stringify(d))});
await p.reload({waitUntil:'networkidle'});
await p.evaluate(()=>{const el=[...document.querySelectorAll('button')].find(e=>(e.textContent||'').trim()==='مسار التعلّم');el&&el.click()});
await p.waitForTimeout(600);
const opened=await p.evaluate(()=>{const rows=[...document.querySelectorAll('.lesson-row')];const nx=rows.find(x=>!x.className.includes('completed'));if(!nx)return 'none';nx.click();return nx.querySelector('.lesson-info b')?.textContent+' locked='+nx.className.includes('locked-row')});
await p.waitForTimeout(700);
const info=await p.evaluate(()=>{const m=document.querySelector('.lesson-modal');if(!m)return {modal:false};return {modal:true,buttons:[...m.querySelectorAll('button')].map(b=>b.className+':'+b.textContent.trim().slice(0,20)),opts:m.querySelectorAll('.quiz-card .answer-option').length,steps:m.querySelector('.lesson-modal-top')?.innerText}});
console.log('opened:',opened);console.log('info:',JSON.stringify(info,null,1));
await p.screenshot({path:'/tmp/shots2/27-a1-lesson.png'});
await b.close();
