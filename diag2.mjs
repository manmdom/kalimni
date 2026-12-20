import { chromium } from '/tmp/kalimni/node_modules/playwright-core/index.mjs';
const BASE='https://manmdom.github.io/kalimni/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar'});
const p=await ctx.newPage();
await p.goto(BASE,{waitUntil:'networkidle'});
// open the mobile menu if present, then tap المفردات
await p.evaluate(()=>{const m=document.querySelector('header button, .menu-btn, button svg.lucide-menu')?.closest('button');if(m)m.click()});
await p.waitForTimeout(400);
const tapped=await p.evaluate(()=>{const els=[...document.querySelectorAll('button')].filter(e=>(e.textContent||'').trim()==='المفردات');if(!els.length)return 0;els[els.length-1].click();return els.length});
await p.waitForTimeout(700);
console.log('elements named المفردات:',tapped);
console.log('flashcard?',await p.evaluate(()=>!!document.querySelector('.flashcard')),'review btns:',await p.evaluate(()=>[...document.querySelectorAll('.review-actions button')].map(b=>b.textContent.trim())));
await p.screenshot({path:'/tmp/shots2/41-vocab.png'});
// video card structure
await p.evaluate(()=>{const m=document.querySelector('button svg.lucide-menu')?.closest('button');if(m)m.click()});
await p.waitForTimeout(300);
await p.evaluate(()=>{const els=[...document.querySelectorAll('button')].filter(e=>(e.textContent||'').trim()==='مكتبة الفيديو');els[els.length-1]&&els[els.length-1].click()});
await p.waitForTimeout(700);
const html=await p.evaluate(()=>{const c=document.querySelector('.video-card');return c?c.outerHTML.slice(0,900):'none'});
console.log('VIDEO CARD HTML:',html);
await p.screenshot({path:'/tmp/shots2/42-videos.png'});
await b.close();
