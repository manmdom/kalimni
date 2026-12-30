import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
const S = JSON.stringify(JSON.stringify(seed));
const stub = (transcript) => `(()=>{
  navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop(){} }], getAudioTracks: () => [] });
  window.MediaRecorder = class { constructor(s){this.s=s;this.ondataavailable=null;this.onstop=null;this.state='inactive';}
    start(){this.state='recording';this._t=setTimeout(()=>{try{this.ondataavailable&&this.ondataavailable({data:new Blob([new Uint8Array(2048)],{type:'audio/webm'})})}catch(e){}},120);}
    stop(){this.state='inactive';clearTimeout(this._t);setTimeout(()=>{try{this.onstop&&this.onstop()}catch(e){}},40);} };
  class SR { constructor(){this.lang='en-US';this.continuous=true;} start(){ setTimeout(()=>{ const one=[{transcript:${JSON.stringify(transcript)}}]; const results=[one]; try{this.onresult&&this.onresult({results})}catch(e){} }, 250); } stop(){} }
  window.SpeechRecognition = SR; window.webkitSpeechRecognition = SR;
  return 1;
})()`;
async function run(transcript, tag){
  await h.open('http://127.0.0.1:8765/kalimni/?r='+Date.now(), 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${S}); 1`);
  await h.open('http://127.0.0.1:8765/kalimni/?r='+Date.now()+'#/tongue', 6500); await h.sleep(2200);
  await h.evaluate(stub(transcript));
  await h.evaluate(`(()=>{const b=document.querySelector('.tg-start'); b&&b.click(); return !!b})()`);
  await h.sleep(2600);                       // countdown 3-2-1 (700ms each) then record
  await h.evaluate(`(()=>{const s=document.querySelector('.tg-stop'); if(s){s.click(); return 'stopped'} return 'no-stop'})()`);
  await h.sleep(2200);
  const res = await h.evaluate(`(()=>{const r=document.querySelector('.tg-result'); if(!r) return {ok:false, body:(document.querySelector('.tg')||{}).innerText||''}; const st=[...r.querySelectorAll('.tg-stat b')].map(x=>x.innerText); return {ok:true, stats:st, words:(r.querySelector('.tg-words')||{}).innerText||'', best:(r.querySelector('.tg-best')||{}).innerText||'', label:(r.querySelector('.verdict-label')||{}).innerText||'', note:(r.querySelector('.verdict-note')||{}).innerText||'', wrong:r.querySelectorAll('.pron-w.wrong,.pron-w.missing').length}})()`);
  console.log(tag, JSON.stringify(res));
  await h.shot(tag+'.png');
}
try {
  await h.open('http://127.0.0.1:8765/kalimni/', 4000);
  await h.evaluate(`localStorage.setItem('kalimni', ${S}); 1`);
  await h.open('http://127.0.0.1:8765/kalimni/?r='+Date.now()+'#/tongue', 6500); await h.sleep(2200);
  await h.shot('tongue-1-sentence.png');
  await h.evaluate(`(()=>{document.querySelector('.tg-start').click(); return 1})()`);
  await h.sleep(400); await h.shot('tongue-2-count.png');
  await run('She sells sea shells by the sea shore and the shells she sells are sea shells.','tongue-3-result-ok');
  await run('She sells sea shell by sea shore and the shell she sell are sea shell.','tongue-4-result-mix');
} finally { await h.close(); }
