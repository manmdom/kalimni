import { chromium } from '/tmp/kalimni/node_modules/playwright-core/index.mjs';
const BASE='https://manmdom.github.io/kalimni/';const issues=[];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:1280,height:900},locale:'ar'});
const p=await ctx.newPage();
p.on('console',m=>{if(m.type()==='error')issues.push('console: '+m.text().slice(0,140))});
p.on('pageerror',e=>issues.push('pageerror: '+e.message.slice(0,140)));
p.on('response',r=>{if(r.status()>=400)issues.push('http'+r.status()+': '+r.url().replace(BASE,'/').slice(0,90))});
const clickText=(t)=>p.evaluate(tt=>{const els=[...document.querySelectorAll('button,a,[role=button]')];const el=els.find(e=>(e.textContent||'').trim()===tt);if(el){el.click();return true}return false},t);
await p.goto(BASE,{waitUntil:'networkidle'});await p.evaluate(()=>localStorage.removeItem('kalimni'));await p.goto(BASE,{waitUntil:'networkidle'});await p.waitForTimeout(400);
const tabs=['الرئيسية','مسار التعلّم','المفردات','الاستماع','المحادثة','مكتبة الفيديو','تحديد المستوى','إنجازاتي'];
for(const t of tabs){const ok=await clickText(t);await p.waitForTimeout(350);const len=await p.evaluate(()=>document.body.innerText.length);if(!ok)issues.push('nav missing: '+t);if(len<200)issues.push('thin page: '+t+' '+len);}
await clickText('مسار التعلّم');await p.waitForTimeout(400);
let n=0,blocked=null;
for(let k=0;k<32;k++){
  const r=await p.evaluate(()=>{const rows=[...document.querySelectorAll('.lesson-row')];const nx=rows.find(x=>!x.className.includes('completed'));if(!nx)return{done:true};const locked=nx.className.includes('locked-row');const label=nx.querySelector('.lesson-info b')?.textContent;if(!locked)nx.click();return{done:false,locked,label}});
  if(r.done)break;
  if(r.locked){blocked=r.label;break}
  await p.waitForTimeout(220);
  const st=await p.evaluate(()=>{const m=document.querySelector('.lesson-modal');if(!m)return 'none';if(m.textContent.includes('الدرس قيد الإعداد'))return 'missing';return 'ok'});
  if(st!=='ok'){issues.push('lesson '+r.label+' -> '+st);break}
  for(let s=0;s<12;s++){
    const last=await p.evaluate(()=>{const o=[...document.querySelectorAll('.lesson-modal .quiz-card .answer-option')];const btn=[...document.querySelectorAll('.lesson-modal .primary-btn.full')].pop();if(o.length)o[0].click();return btn?btn.textContent.includes('كمّل الدرس'):'nobtn'});
    if(last==='nobtn'){issues.push('no primary btn in '+r.label);break}
    await p.waitForTimeout(60);
    await p.evaluate(()=>{const btn=[...document.querySelectorAll('.lesson-modal .primary-btn.full')].pop();if(btn)btn.click()});
    await p.waitForTimeout(110);
    if(last==='last')break;
  }
  await p.waitForTimeout(200);
  const kind=await p.evaluate(()=>document.querySelector('.levelup-modal')?'levelup':document.querySelector('.done-modal')?'done':'none');
  if(kind==='none')issues.push('no completion popup after '+r.label);
  await clickText('كمّل رحلتك');await p.waitForTimeout(150);
  n++;
}
console.log('lessons completed:',n,'| blocked at:',blocked||'none');
console.log('progress:',(await p.evaluate(()=>[...document.querySelectorAll('.progress-label')].map(e=>e.textContent).join(' '))));
console.log('xp shown:',await p.evaluate(()=>document.body.innerText.match(/(\d+)\s*XP/)?.[0]));
console.log('ISSUES('+issues.length+'):');const seen=new Set();for(const i of issues){if(seen.has(i))continue;seen.add(i);console.log(' -',i)}
await b.close();
