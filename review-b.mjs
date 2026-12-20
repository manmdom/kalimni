import { chromium } from '/tmp/kalimni/node_modules/playwright-core/index.mjs';
const BASE=process.argv[2]||'https://manmdom.github.io/kalimni/';
const issues=[];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:1280,height:900},locale:'ar'});
const p=await ctx.newPage();
p.on('pageerror',e=>issues.push('pageerror: '+e.message.slice(0,120)));
p.on('console',m=>{if(m.type()==='error')issues.push('console: '+m.text().slice(0,120))});
p.on('response',r=>{if(r.status()>=400&&!r.url().includes('/audio/'))issues.push('http'+r.status()+': '+r.url().replace(BASE,'/').slice(0,80))});
await p.goto(BASE,{waitUntil:'networkidle'});
// seed: nothing done, but open each lesson via the path by unlocking: instead mark all previous lessons done before each open
const titles=await p.evaluate(()=>[...document.querySelectorAll('.lesson-row .lesson-info b')].map(e=>e.textContent));
await p.evaluate(()=>{const el=[...document.querySelectorAll('button')].find(e=>(e.textContent||'').trim()==='مسار التعلّم');el&&el.click()});
await p.waitForTimeout(400);
const rows=await p.evaluate(()=>[...document.querySelectorAll('.lesson-row .lesson-info b')].map(e=>e.textContent));
console.log('lesson rows on path:',rows.length);
for(let i=0;i<rows.length;i++){
  // unlock row i by marking every earlier title done, then reload
  await p.evaluate(([i,rs])=>{const d=JSON.parse(localStorage.getItem('kalimni')||'{}');d.done=rs.slice(0,i);d.name=d.name||'محمد';d.level='A0';localStorage.setItem('kalimni',JSON.stringify(d))},[i,rows]);
  await p.reload({waitUntil:'networkidle'});
  await p.evaluate(()=>{const el=[...document.querySelectorAll('button')].find(e=>(e.textContent||'').trim()==='مسار التعلّم');el&&el.click()});
  await p.waitForTimeout(250);
  const opened=await p.evaluate(i=>{const r=[...document.querySelectorAll('.lesson-row')][i];if(!r)return false;if(r.className.includes('locked-row'))return 'locked';r.click();return true},i);
  if(opened!==true){issues.push('row '+i+' ('+rows[i]+') not openable: '+opened);continue}
  await p.waitForTimeout(300);
  let steps=0,ok=true;
  for(let s=0;s<12;s++){
    const st=await p.evaluate(()=>{const m=document.querySelector('.lesson-modal');if(!m)return {k:'none'};if(m.textContent.includes('الدرس قيد الإعداد'))return {k:'missing'};const o=[...m.querySelectorAll('.quiz-card .answer-option')];const btn=[...m.querySelectorAll('.primary-btn.full')].pop();return {k:'ok',opts:o.length,btn:btn?btn.textContent.trim():null,last:btn?btn.textContent.includes('كمّل الدرس'):false}});
    if(st.k!=='ok'){issues.push('lesson '+rows[i]+' -> '+st.k);ok=false;break}
    if(!st.btn){issues.push('lesson '+rows[i]+' step '+(s+1)+' has no primary button (opts '+st.opts+')');ok=false;break}
    if(st.opts===0)issues.push('lesson '+rows[i]+' step '+(s+1)+' has no quiz options');
    await p.evaluate(()=>{const o=[...document.querySelectorAll('.lesson-modal .quiz-card .answer-option')];if(o[0])o[0].click()});
    await p.waitForTimeout(70);
    await p.evaluate(()=>{const btn=[...document.querySelectorAll('.lesson-modal .primary-btn.full')].pop();if(btn)btn.click()});
    await p.waitForTimeout(140);
    steps++;
    if(st.last)break;
  }
  const done=await p.evaluate(()=>!!(document.querySelector('.done-modal')||document.querySelector('.levelup-modal')));
  if(!done&&ok)issues.push('lesson '+rows[i]+': no completion popup after '+steps+' steps');
  await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').trim()==='كمّل رحلتك');if(b)b.click()});
  await p.waitForTimeout(150);
  if(i%5===0)console.log('checked',i+1,'/',rows.length,'steps in last:',steps);
}
console.log('ISSUES('+issues.length+'):');
const seen=new Set();for(const i of issues){if(seen.has(i))continue;seen.add(i);console.log(' -',i)}
await b.close();
