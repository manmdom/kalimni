import { start } from './lib/harness.mjs';
import fs from 'node:fs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = JSON.parse(fs.readFileSync('/tmp/seed.json','utf8'));
try {
  await h.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false, screenWidth: 1280, screenHeight: 1000 });
  await h.open('https://kalimni.pages.dev/', 5000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); localStorage.setItem('kalimni:v1:production', JSON.stringify({'a0-01':{firstTryCorrect:1,firstTryTotal:1},'a0-02':{firstTryCorrect:1,firstTryTotal:1},'a0-03':{firstTryCorrect:1,firstTryTotal:1}})); 1`);
  const sig = await h.evaluate(`(async()=>{ try {
    try{ await document.fonts.load('104px "CertScript"'); }catch(e){}
    await document.fonts.ready;
    const c=document.createElement('canvas'); c.width=900; c.height=260;
    const g=c.getContext('2d'); g.clearRect(0,0,900,260);
    g.save(); g.translate(20,20); g.rotate(-0.05);
    g.fillStyle='#152a6b';
    g.font='104px "CertScript", "Pinyon Script", cursive';
    g.fillText('Salem M. Alfitouri', 10, 150);
    g.restore();
    g.strokeStyle='#152a6b'; g.lineCap='round'; g.lineWidth=3.4;
    g.beginPath(); g.moveTo(60,196); g.quadraticCurveTo(300,214,560,192); g.quadraticCurveTo(700,182,840,198); g.stroke();
    g.lineWidth=2.2; g.beginPath(); g.moveTo(600,206); g.quadraticCurveTo(720,196,860,206); g.stroke();
    return c.toDataURL('image/png'); } catch(e){ return 'ERR:'+e; } })()`);
  await h.evaluate(`localStorage.setItem('kalimni:signature', ${JSON.stringify(sig)}); 1`);
  await h.open('https://kalimni.pages.dev/?v='+Date.now()+'#/achievements', 7000); await h.sleep(2500);
  await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('شهادة')); if(b) b.click(); return 1})()`);
  await h.sleep(2500);
  await h.evaluate(`(()=>{const f=document.querySelector('.cert-frame'); f.scrollIntoView({block:'center'}); return 1})()`);
  await h.sleep(900);
  const rect = await h.evaluate(`(()=>{const f=document.querySelector('.cert-frame'); const r=f.getBoundingClientRect(); return {x:r.x+window.scrollX,y:r.y+window.scrollY,w:r.width,h:r.height}})()`);
  const scale = 3.6;
  const shotRes = await h.send('Page.captureScreenshot', { format:'png', captureBeyondViewport:true, clip:{ x:rect.x+1, y:rect.y+1, width:rect.w-2, height:rect.h-2, scale } });
  fs.writeFileSync('/downloads/cert-A0.png', Buffer.from(shotRes.data,'base64'));
  console.log('RECT', JSON.stringify(rect), 'saved', Math.round((rect.w-2)*scale)+'x'+Math.round((rect.h-2)*scale));
} finally { await h.close(); }
