import { start } from '/workspace/kalimni/tests/lib/harness.mjs';
import fs from 'fs';
const ANS = JSON.parse(fs.readFileSync('/tmp/answers.json','utf8'));
const h = await start({ root: 'out' });
const key = (n) => new Date(Date.now() - n*86400000).toISOString().slice(0,10);
const P = { name:'محمد', xp:250, done:[], level:'C1', learned:[], streak:8, levelDone:[], certName:'Mohammed',
  weekLog:{[key(0)]:{l:2,w:12,m:14}}, lastDay:key(0), goalMin:20, avatar:'', account:{type:'google',email:'abcrainbowclub@proton.me'}, introDone:true };
await h.open(h.url('/'));
await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(P))}); 1`);
await h.send('Emulation.setDeviceMetricsOverride', { width:390, height:844, deviceScaleFactor:2, mobile:true });
await h.open(h.url('/'), 4000); await h.sleep(2000);
const fonts = await h.evaluate(`(()=>{const perfs=performance.getEntriesByType('resource').filter(r=>/woff2/.test(r.name)).map(r=>r.name.replace(location.origin,'')+' '+(r.transferSize||0));const ok=document.fonts.check('400 16px "IBM Plex Sans Arabic"');return JSON.stringify({fontFiles:perfs.slice(0,4),count:perfs.length,loaded:ok})})()`);
console.log('FONTS:', fonts);
await h.shot('v10-home.png');
// vocabulary chips order
await h.evaluate("(document.querySelectorAll('.nav-link')[2]||{click(){}}).click(); 1"); await h.sleep(1500);
const chips = await h.evaluate(`JSON.stringify([...document.querySelectorAll('.vocab-controls .chip')].map(c=>c.textContent.trim()))`);
console.log('CHIPS:', chips);
await h.shot('v10-vocab.png');
// videos: only one plays
await h.evaluate("(document.querySelectorAll('.nav-link')[7]||{click(){}}).click(); 1"); await h.sleep(3000);
const vids = await h.evaluate(`(()=>{const v=[...document.querySelectorAll('.video-stage video')];return JSON.stringify({count:v.length,preload:v.map(x=>x.preload),autoplay:v.map(x=>x.autoplay)})})()`);
console.log('VIDEOS:', vids);
await h.evaluate("[...document.querySelectorAll('.vctl-btn')].slice(0,2).forEach((b,i)=>setTimeout(()=>b.click(),i*1500)); 1");
await h.sleep(4000);
const playing = await h.evaluate(`(()=>{const v=[...document.querySelectorAll('.video-stage video')];return JSON.stringify({states:v.map(x=>({paused:x.paused,t:Math.round(x.currentTime)}))})})()`);
console.log('AFTER TWO PLAYS:', playing);
await h.shot('v10-videos.png');
process.exit(0);
