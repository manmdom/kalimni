import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args:['--no-sandbox','--disable-gpu'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ar' });
const p = await c.newPage();
await p.addInitScript(()=>{ try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:340,streak:4,level:'A1'})); }catch(e){} });
await p.goto(process.argv[2], { waitUntil:'networkidle' });
await p.waitForTimeout(1400);
const counts = await p.evaluate(()=>({
  divRoleButton: document.querySelectorAll('div[role="button"]').length,
  divTab0: document.querySelectorAll('div[tabindex="0"]').length,
  chips: document.querySelectorAll('.chip').length,
  cards: document.querySelectorAll('.flashcard').length
}));
// patterns: focus the flashcard by keyboard and flip with Enter
await p.evaluate(()=>{ [...document.querySelectorAll('.nav-link')].find(a=>a.textContent.includes('الأنماط'))?.click(); });
await p.waitForTimeout(900);
const before = await p.evaluate(()=>document.querySelector('.flashcard .card-hint')?.textContent||'');
await p.evaluate(()=>document.querySelector('.flashcard')?.focus());
const focused = await p.evaluate(()=>({tag:document.activeElement.tagName, role:document.activeElement.getAttribute('role'), outline:getComputedStyle(document.activeElement).outlineWidth}));
await p.keyboard.press('Enter');
await p.waitForTimeout(500);
const afterEnter = await p.evaluate(()=>document.querySelector('.flashcard .card-hint')?.textContent||'');
await p.keyboard.press(' ');
await p.waitForTimeout(500);
const afterSpace = await p.evaluate(()=>document.querySelector('.flashcard .card-hint')?.textContent||'');
// a level chip via keyboard
await p.evaluate(()=>{const ch=[...document.querySelectorAll('.chip')].find(c=>c.textContent.includes('A0')); ch&&ch.focus();});
await p.keyboard.press('Enter');
await p.waitForTimeout(600);
const chipState = await p.evaluate(()=>{const a=[...document.querySelectorAll('.chip')].find(c=>c.className.includes('active')); return a?a.textContent.trim().slice(0,12):'';});
console.log(JSON.stringify({counts, focused, before, afterEnter, afterSpace, chipState}, null, 1));
await p.screenshot({ path:'/downloads/kalimni-design/a11y-flip-390.png', clip:{x:0,y:0,width:390,height:844} });
await b.close();
