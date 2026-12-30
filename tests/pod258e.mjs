import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
try {
  await h.open('https://kalimni.pages.dev/', 4500);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://kalimni.pages.dev/', 6000); await h.sleep(2500);
  await h.evaluate(`(()=>{document.querySelector('.k-lesson').click(); return 1})()`);
  await h.sleep(2200);
  console.log('CARD', JSON.stringify(await h.evaluate(`(()=>{const lp=document.querySelector('.lp'); if(!lp) return {lp:false}; const tx=document.querySelector('.lp-tx'); const r=tx?tx.getBoundingClientRect():null; const cs=tx?getComputedStyle(tx):null; return {lp:true, lessonTitle:(document.querySelector('.ls-banner h2')||{}).innerText||'', txText:tx?tx.innerText.trim():'', txW:r?Math.round(r.width):0, txH:r?Math.round(r.height):0, txBg:cs?cs.backgroundColor:'', visible:!!(r&&r.width>0&&r.height>0&&cs.display!=='none'), linesBefore:lp.querySelectorAll('.lp-line').length}})()`)));
  await h.evaluate(`(()=>{const lp=document.querySelector('.lp'); if(lp) lp.scrollIntoView({block:'center'}); return 1})()`);
  await h.sleep(600); await h.shot('pod258-btn.png');
  await h.evaluate(`(()=>{document.querySelector('.lp-tx').click(); return 1})()`);
  await h.sleep(900);
  console.log('PANEL', JSON.stringify(await h.evaluate(`(()=>{const p=document.querySelector('.lp-lines'); if(!p) return null; const en=p.querySelector('.lp-en'); const cs=getComputedStyle(en); return {lines:p.querySelectorAll('.lp-line').length, head:(p.querySelector('.lp-tx-head b')||{}).innerText||'', close:!!p.querySelector('.lp-tx-close'), wrap:cs.overflowWrap, dir:cs.direction, h:Math.round(p.getBoundingClientRect().height), first:en.innerText.slice(0,60)}})()`)));
  await h.evaluate(`(()=>{const p=document.querySelector('.lp-lines'); if(p) p.scrollIntoView({block:'center'}); return 1})()`);
  await h.sleep(600); await h.shot('pod258-text.png');
  await h.evaluate(`(()=>{const c=document.querySelector('.modal-close'); if(c) c.click(); return 1})()`);
  await h.sleep(800);
  // lessons list -> find a lesson without episode
  await h.evaluate(`(()=>{const b=[...document.querySelectorAll('.k-nav button, nav button')].find(x=>x.innerText.trim()==='الدروس'); b&&b.click(); return !!b})()`);
  await h.sleep(1500);
  console.log('LESSONS', JSON.stringify(await h.evaluate(`[...document.querySelectorAll('button')].map(b=>b.className).filter(c=>/lesson|row|card/i.test(c)).slice(0,12)`)));
  console.log('TXT', (await h.evaluate(`document.querySelector('.page-content').innerText`)).slice(0,300).replace(/\n/g,' / '));
} finally { await h.close(); }
