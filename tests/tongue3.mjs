import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
const S = JSON.stringify(JSON.stringify(seed));
const install = `(()=>{
  navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop(){} }], getAudioTracks: () => [] });
  window.MediaRecorder = class { constructor(s){this.s=s;this.ondataavailable=null;this.onstop=null;this.state='inactive';}
    start(){this.state='recording';this._t=setTimeout(()=>{try{this.ondataavailable&&this.ondataavailable({data:new Blob([new Uint8Array(2048)],{type:'audio/webm'})})}catch(e){}},120);}
    stop(){this.state='inactive';clearTimeout(this._t);setTimeout(()=>{try{this.onstop&&this.onstop()}catch(e){}},40);} };
  class SR { constructor(){this.lang='en-US';this.continuous=true;} start(){ setTimeout(()=>{ const one=[{transcript:window.__TX||''}]; const results=[one]; try{this.onresult&&this.onresult({results})}catch(e){} }, 250); } stop(){} }
  window.SpeechRecognition = SR; window.webkitSpeechRecognition = SR; return 1;
})()`;
const go = async (tx, tag) => {
  await h.evaluate(`window.__TX = ${JSON.stringify(tx)}; 1`);
  await h.evaluate(`(()=>{const b=document.querySelector('.tg-start')||document.querySelector('.tg-actions .primary-btn'); b&&b.click(); return !!b})()`);
  await h.sleep(2600);
  await h.evaluate(`(()=>{const s=document.querySelector('.tg-stop'); if(s){s.click(); return 1} return 0})()`);
  await h.sleep(2400);
  const r = await h.evaluate(`(()=>{const r=document.querySelector('.tg-result'); if(!r) return null; return {stats:[...r.querySelectorAll('.tg-stat b')].map(x=>x.innerText), words:(r.querySelector('.tg-words')||{}).innerText||'', best:(r.querySelector('.tg-best')||{}).innerText||'', label:(r.querySelector('.verdict-label')||{}).innerText||'', wrong:r.querySelectorAll('.pron-w.wrong,.pron-w.missing').length}})()`);
  console.log(tag, JSON.stringify(r));
  await h.shot(tag+'.png');
};
try {
  await h.open('http://127.0.0.1:8765/kalimni/?r='+Date.now(), 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${S}); 1`);
  await h.open('http://127.0.0.1:8765/kalimni/?r='+Date.now()+'#/tongue', 6500); await h.sleep(2500);
  console.log('GROUPS', JSON.stringify(await h.evaluate(`[...document.querySelectorAll('.tg-group')].map(g=>({label:(g.querySelector('.tg-list-title')||{}).innerText||'', n:g.querySelectorAll('.tg-item').length}))`)));
  const txt = await h.evaluate(`document.querySelector('.tg-sentence').innerText`);
  console.log('TEXT', JSON.stringify(txt), 'words', txt.trim().split(/\s+/).length);
  await h.shot('tongue-levels.png');
  await h.evaluate(install);
  await go(txt, 'tongue-result-ok');
  await h.evaluate(`(()=>{const b=document.querySelector('.tg-actions .primary-btn'); b&&b.click(); return 1})()`);
  await h.sleep(600);
  const txt2 = await h.evaluate(`document.querySelector('.tg-sentence').innerText`);
  const broken = txt2.split(/\s+/).filter((w,i)=>i%4!==3).join(' ');
  await go(broken, 'tongue-result-mix');
} finally { await h.close(); }
