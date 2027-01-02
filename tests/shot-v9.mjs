import { start } from '/workspace/kalimni/tests/lib/harness.mjs';
const h = await start({ root: 'out' });
const key = (n) => new Date(Date.now() - n*86400000).toISOString().slice(0,10);
const P = { name:'محمد', xp:250, done:[], level:'C1', learned:[], streak:8, levelDone:[], certName:'Mohammed',
  weekLog:{[key(0)]:{l:2,w:12,m:14}}, lastDay:key(0), goalMin:20, avatar:'', account:{type:'google',email:'abcrainbowclub@proton.me'}, introDone:true };
await h.open(h.url('/'));
await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(P))}); 1`);
await h.send('Emulation.setDeviceMetricsOverride', { width:390, height:844, deviceScaleFactor:2, mobile:true });
await h.open(h.url('/'), 4000); await h.sleep(1200);
await h.evaluate("(document.querySelectorAll('.nav-link')[7]||{click(){}}).click(); 1");
await h.sleep(2500);
await h.evaluate("(document.querySelector('.media-start')||{click(){}}).click(); 1");
await h.sleep(4000);
// turn the Arabic captions on
await h.evaluate("[...document.querySelectorAll('button')].filter(b=>/عربية/.test(b.textContent)).forEach(b=>b.click()); 1");
await h.sleep(1200);
await h.evaluate("(document.querySelector('.vctl-btn')||{click(){}}).click(); 1"); // pause at a cue
await h.sleep(1500);
await h.shot('v9-captions-inline.png');
const before = await h.evaluate("JSON.stringify({fs:!!document.fullscreenElement,video:!!document.querySelector('.video-stage video'),cap:(document.querySelector('.cap-overlay .cap-ar')||{}).textContent||'',ctl:!!document.querySelector('.vctl')})");
console.log('BEFORE FS:', before);
// real fullscreen on the container
await h.evaluate("(document.querySelector('.stage-fs')||{click(){}}).click(); 1");
await h.sleep(2200);
const after = await h.evaluate("JSON.stringify({fsTag:(document.fullscreenElement||{}).tagName||'',fsClass:(document.fullscreenElement||{}).className||'',cap:(document.querySelector('.cap-overlay .cap-ar')||{}).textContent||'',capVisible:!!(document.querySelector('.cap-overlay .cap-ar')&&document.querySelector('.cap-overlay .cap-ar').getBoundingClientRect().height>0),ctl:!!document.querySelector('.vctl'),w:innerWidth,h:innerHeight})");
console.log('IN FS:', after);
await h.shot('v9-fullscreen-caption.png');
process.exit(0);
