import { start } from './lib/harness.mjs';
import fs from 'node:fs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = {
  name:'سالم محمد الفيتوري', certName:'Salem Mohamed Alfitouri', level:'A0', xp:1240, streak:12,
  done:[], learned:Array.from({length:120},(_,i)=>'w'+i), levelDone:['A0'], certName2:'',
  introDone:true, account:{type:'guest'}, weekLog:{}, hw:{}, sitDone:[], listenDone:[]
};
try {
  await h.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false, screenWidth: 1280, screenHeight: 1000 });
  await h.open('https://kalimni.pages.dev/', 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  // signature: draw a handwriting-like signature on a canvas and store it like the app does
  const sig = await h.evaluate(`(()=>{ try {
    const c=document.createElement('canvas'); c.width=520; c.height=200;
    const x=c.getContext('2d'); x.clearRect(0,0,520,200);
    x.strokeStyle='#1c2a6b'; x.lineCap='round'; x.lineJoin='round';
    function stroke(pts,w){ x.lineWidth=w; x.beginPath(); x.moveTo(pts[0][0],pts[0][1]); for(let i=1;i<pts.length-1;i++){const mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2; x.quadraticCurveTo(pts[i][0],pts[i][1],mx,my);} x.stroke(); }
    stroke([[40,140],[70,80],[95,60],[110,95],[120,150],[140,110],[165,70],[180,120],[200,150],[215,100],[240,70],[255,120],[275,150]],7);
    stroke([[285,150],[320,60],[345,150],[370,70],[395,150]],5);
    stroke([[60,168],[140,160],[230,168],[330,158],[420,166]],4);
    stroke([[420,150],[455,90],[470,130],[488,100]],4);
    return c.toDataURL('image/png'); } catch(e){ return 'ERR:'+String(e); }
  })()`);
  console.log('SIGLEN', String(sig).length, String(sig).slice(0,40));
  if(String(sig).startsWith('ERR')) throw new Error(sig);
  await h.evaluate(`localStorage.setItem('kalimni:signature', ${JSON.stringify(sig)}); 1`);
  await h.open('https://kalimni.pages.dev/?v='+Date.now()+'#/achievements', 7000); await h.sleep(2500);
  const opened = await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('شهادة')); if(!b) return false; b.click(); return true})()`);
  await h.sleep(2500);
  console.log('OPENED', opened, 'frame', await h.evaluate(`!!document.querySelector('.cert-frame')`));
  await h.evaluate(`(()=>{const f=document.querySelector('.cert-frame'); f.scrollIntoView({block:'center'}); return 1})()`);
  await h.sleep(800);
  const rect = await h.evaluate(`(()=>{const f=document.querySelector('.cert-frame'); const r=f.getBoundingClientRect(); return {x:r.x+window.scrollX,y:r.y+window.scrollY,w:r.width,h:r.height}})()`);
  console.log('RECT', JSON.stringify(rect));
  const scale = Math.min(5, Math.max(2, 2400 / Math.max(rect.w, rect.h)));
  const shotRes = await h.send('Page.captureScreenshot', { format:'png', captureBeyondViewport:true, clip:{ x:rect.x, y:rect.y, width:rect.w, height:rect.h, scale } });
  fs.writeFileSync('/downloads/cert-A0.png', Buffer.from(shotRes.data,'base64'));
  console.log('saved', Math.round(rect.w*scale)+'x'+Math.round(rect.h*scale));
  await h.shot('cert-page.png');
} finally { await h.close(); }
