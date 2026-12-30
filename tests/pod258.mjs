import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true,
  account:{type:'guest'} };
const S = JSON.stringify(JSON.stringify(seed));
try {
  await h.open('https://kalimni.pages.dev/', 4500);
  await h.evaluate(`localStorage.setItem('kalimni', ${S}); 1`);
  await h.open('https://kalimni.pages.dev/', 6000); await h.sleep(2500);
  // nav to lessons
  await h.evaluate(`(()=>{const b=[...document.querySelectorAll('.nav-link')].find(x=>x.innerText.includes('الدروس')); b&&b.click(); return !!b})()`);
  await h.sleep(1500);
  const titles = await h.evaluate(`[...document.querySelectorAll('.lesson-row')].map(r=>r.innerText.split('\\n')[0]).slice(0,6)`);
  console.log('ROWS', JSON.stringify(titles));
  const opened = await h.evaluate(`(()=>{const r=[...document.querySelectorAll('.lesson-row')].find(x=>x.innerText.includes('الحروف: اسم وصوت')); if(!r) return false; r.click(); return true})()`);
  await h.sleep(2000);
  const card = await h.evaluate(`(()=>{const lp=document.querySelector('.lp'); const tx=document.querySelector('.lp-tx'); if(!lp||!tx) return {lp:!!lp, tx:!!tx}; const r=tx.getBoundingClientRect(); const cs=getComputedStyle(tx); return {lp:true, tx:true, text:tx.innerText.trim(), w:Math.round(r.width), h:Math.round(r.height), visible:r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none', bg:cs.backgroundColor, color:cs.color}})()`);
  console.log('CARD', opened, JSON.stringify(card));
  await h.evaluate(`(()=>{const lp=document.querySelector('.lp'); if(lp) lp.scrollIntoView({block:'center'}); return 1})()`);
  await h.sleep(600);
  await h.shot('pod258-btn.png');
  await h.evaluate(`(()=>{const b=document.querySelector('.lp-tx'); b&&b.click(); return 1})()`);
  await h.sleep(900);
  const panel = await h.evaluate(`(()=>{const p=document.querySelector('.lp-lines'); if(!p) return null; const lines=p.querySelectorAll('.lp-line'); const en=p.querySelector('.lp-en'); const cs=en?getComputedStyle(en):null; return {open:true, lines:lines.length, head:(p.querySelector('.lp-tx-head b')||{}).innerText||'', closeBtn:!!p.querySelector('.lp-tx-close'), wrap:cs?cs.overflowWrap:'', dir:cs?cs.direction:'', panelH:Math.round(p.getBoundingClientRect().height)}})()`);
  console.log('PANEL', JSON.stringify(panel));
  await h.evaluate(`(()=>{const p=document.querySelector('.lp-lines'); if(p) p.scrollIntoView({block:'center'}); return 1})()`);
  await h.sleep(600);
  await h.shot('pod258-text.png');
  // a lesson with no episode
  await h.evaluate(`(()=>{const c=document.querySelector('.modal-close'); if(c) c.click(); return 1})()`);
  await h.sleep(900);
  const res = await h.evaluate(`(async()=>{
    const rows=[...document.querySelectorAll('.lesson-row')];
    for (const r of rows){
      const t=r.innerText.split('\\n')[0];
      if(t.includes('الحروف: اسم وصوت')) continue;
      r.click(); await new Promise(s=>setTimeout(s,900));
      const has=!!document.querySelector('.lp');
      if(!has){ return {title:t, hasPodcast:false, modalOpen:!!document.querySelector('.modal'), lpHtml:document.querySelectorAll('.lp').length} }
      const c=document.querySelector('.modal-close'); if(c) c.click(); await new Promise(s=>setTimeout(s,500));
    }
    return {title:null};
  })()`);
  console.log('NOEP', JSON.stringify(res));
  await h.sleep(600);
  await h.shot('pod258-noep.png');
} finally { await h.close(); }
