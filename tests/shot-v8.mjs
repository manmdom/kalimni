import { start } from '/workspace/kalimni/tests/lib/harness.mjs';
import fs from 'fs';
const ANS = JSON.parse(fs.readFileSync('/tmp/answers.json','utf8'));
const h = await start({ root: 'out' });
const key = (n) => new Date(Date.now() - n*86400000).toISOString().slice(0,10);
const P = { name:'محمد', xp:250, done:[], level:null, learned:[], streak:8, levelDone:[], certName:'Mohammed',
  weekLog:{[key(0)]:{l:2,w:12,m:14}}, lastDay:key(0), goalMin:20, avatar:'', account:{type:'google',email:'abcrainbowclub@proton.me'}, introDone:true };
await h.open(h.url('/'));
await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(P))}); 1`);
await h.send('Emulation.setDeviceMetricsOverride', { width:390, height:844, deviceScaleFactor:2, mobile:true });
await h.open(h.url('/'), 4000); await h.sleep(1200);

// open the placement test from the home level card
await h.evaluate("(document.querySelector('.hm-stat.lvl')||{click(){}}).click(); 1");
await h.sleep(1200);

for (let i=0;i<18;i++){
  const st = await h.evaluate(`JSON.stringify({q:(document.querySelector('.placement-card h2')||{}).textContent||'',opts:[...document.querySelectorAll('.answer-option')].map(b=>b.textContent.trim())})`);
  const { q, opts } = JSON.parse(st);
  const want = ANS[q.trim()];
  let idx = opts.findIndex(o => o === (want||'').trim());
  if (idx < 0) idx = 0;
  await h.evaluate(`(document.querySelectorAll('.answer-option')[${idx}]||{click(){}}).click(); 1`);
  await h.sleep(260);
  await h.evaluate("[...document.querySelectorAll('button')].filter(b=>/تأكيد الإجابة/.test(b.textContent)&&!b.disabled).forEach(b=>b.click()); 1");
  await h.sleep(360);
  await h.evaluate("[...document.querySelectorAll('button')].filter(b=>/^التالي/.test(b.textContent.trim())&&!b.disabled).forEach(b=>b.click()); 1");
  await h.sleep(420);
}
await h.sleep(1200);
const state = await h.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('kalimni')||'{}');return JSON.stringify({level:d.level,levelAt:d.levelAt,xp:d.xp,name:d.name})})()");
console.log('AFTER PLACEMENT:', state);
await h.shot('v8-placement-result.png');

// go home
await h.evaluate("(document.querySelectorAll('.nav-link')[0]||{click(){}}).click(); 1");
await h.sleep(1400);
await h.shot('v8-home.png');
const home = await h.evaluate(`JSON.stringify({lvl:(document.querySelector('.hm-stat.lvl b')||{}).textContent,xpCard:(document.querySelector('.hm-stat.xp b')||{}).textContent,xpTop:(document.querySelector('.top-xp')||{}).textContent,name:(document.querySelector('.hm-hello b, .hero-hello b, h1')||{}).textContent})`);
console.log('HOME:', home);

// reload: does the level survive?
await h.open(h.url('/'), 4000); await h.sleep(1500);
const after = await h.evaluate(`JSON.stringify({lvl:(document.querySelector('.hm-stat.lvl b')||{}).textContent,xpCard:(document.querySelector('.hm-stat.xp b')||{}).textContent,xpTop:(document.querySelector('.top-xp')||{}).textContent,stored:JSON.parse(localStorage.getItem('kalimni')||'{}').level})`);
console.log('AFTER RELOAD:', after);
await h.shot('v8-home-reload.png');
// content follows the level: path, vocabulary, videos
await h.evaluate("(document.querySelectorAll('.nav-link')[1]||{click(){}}).click(); 1");
await h.sleep(1600); await h.shot('v8-path.png');
await h.evaluate("(document.querySelectorAll('.nav-link')[2]||{click(){}}).click(); 1");
await h.sleep(1600); await h.shot('v8-vocab.png');
await h.evaluate("(document.querySelectorAll('.nav-link')[7]||{click(){}}).click(); 1");
await h.sleep(2000); await h.shot('v8-videos.png');
process.exit(0);
