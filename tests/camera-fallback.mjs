// The Word Cam camera button has to say what went wrong and keep the gallery one
// tap away: no camera, permission denied, camera busy. Runs against out/.
import { start, fail } from './lib/harness.mjs';

const h = await start({ root: 'out' });
const PROFILE = { name: 'محمد', xp: 0, done: [], level: 'C1', learned: [], streak: 0, levelDone: [], certName: 'Mohammed Mansour' };

const problems = [];
const openCamTab = async () => {
  await h.evaluate(`(()=>{const n=[...document.querySelectorAll('button,a')].find(x=>(x.textContent||'').trim()==='أدوات الذكاء');if(n)n.click();return 1})()`);
  await h.sleep(900);
  await h.evaluate(`(()=>{const t=[...document.querySelectorAll('button')].find(b=>(b.textContent||'').trim()==='كاميرا');if(t)t.click();return 1})()`);
  await h.sleep(900);
};
const clickCamera = async () => h.evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/صوّر بالكاميرا/.test(x.textContent||''));if(!b)return false;b.click();return true})()`);
const state = async () => h.evaluate(`(()=>{const t=document.body.innerText||'';return {
  msg:(t.match(/ما (?:لقيناش|عطيتناش|قدرناش)[^\\n]*/)||[])[0]||'',
  gallery:/اختار صورة من معرضك/.test(t),
  phoneCam:/صوّر بكاميرا التلفون/.test(t),
  live:!!document.querySelector('.ai-cam-video'),
}})()`);

try {
  await h.open(h.url('/'));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(PROFILE))}); 1`);
  await h.open(h.url('/'), 3200);

  // 1. no camera at all (headless Chrome)
  await openCamTab();
  const clicked = await clickCamera();
  await h.sleep(1800);
  const s1 = await state();
  console.log('no-camera:', JSON.stringify(s1));
  if (!clicked) problems.push('camera: the "صوّر بالكاميرا" button was not found');
  if (!s1.msg) problems.push('no-camera: no message shown');
  if (!s1.gallery) problems.push('no-camera: gallery fallback missing');

  // each case starts from a fresh page so one failure cannot mask the next
  const fresh = async () => { await h.open(h.url('/'), 1600); await openCamTab(); };

  // 2. permission denied
  await fresh();
  await h.evaluate(`(()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(Object.assign(new Error('denied'),{name:'NotAllowedError'}));return 1})()`);
  await clickCamera();
  await h.sleep(1500);
  const s2 = await state();
  console.log('denied:', JSON.stringify(s2));
  if (!/إذن الكاميرا/.test(s2.msg)) problems.push('denied: the message does not name the permission');
  if (!s2.gallery || !s2.phoneCam) problems.push('denied: fallbacks missing');

  // 3. camera busy
  await fresh();
  await h.evaluate(`(()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(Object.assign(new Error('busy'),{name:'NotReadableError'}));return 1})()`);
  await clickCamera();
  await h.sleep(1500);
  const s3 = await state();
  console.log('busy:', JSON.stringify(s3));
  if (!/مشغولة/.test(s3.msg)) problems.push('busy: the message does not say the camera is busy');
  if (!s3.gallery) problems.push('busy: gallery fallback missing');

  // 4. working camera (fake stream) shows the live preview
  await fresh();
  await h.evaluate(`(()=>{const c=document.createElement('canvas');c.width=64;c.height=48;const s=c.captureStream?c.captureStream(5):null;navigator.mediaDevices.getUserMedia=()=>Promise.resolve(s||new MediaStream());return 1})()`);
  await clickCamera();
  await h.sleep(1200);
  const s4 = await state();
  console.log('live:', JSON.stringify(s4));
  if (!s4.live) problems.push('live: the video preview did not appear');

  await h.shot('camera-fallback.png');
} catch (e) {
  problems.push('harness: ' + e.message);
}

if (problems.length) {
  console.log('\nCAMERA CHECK FAILED:');
  for (const p of problems) console.log('  - ' + p);
  process.exit(1);
}
console.log('\nCAMERA FALLBACKS OK');
process.exit(0);
