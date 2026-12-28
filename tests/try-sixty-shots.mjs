// صور «جرّب ٦٠ ثانية» على 390px: الرئيسية، الخطوات الأربعة، والبطاقة الناتجة.
// يستعمل نفس harness المراجعة (Chrome headless + CDP) وما يحتاجش أي مكتبة زيادة.
import fs from 'node:fs';
import path from 'node:path';
import { start } from './lib/harness.mjs';

const h = await start({ root: 'out', chromeArgs: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const out = 'tests/artifacts';
const png = (name, base64) => {
  const f = path.join(out, name);
  fs.writeFileSync(f, Buffer.from(base64, 'base64'));
  return f;
};
const shotFull = async (name) => {
  const r = await h.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  return png(name, r.data);
};

try {
  await h.open(h.url('/'), 2200);
  await h.evaluate(
    `localStorage.setItem('kalimni', ${JSON.stringify(
      JSON.stringify({ name: 'محمد', account: { type: 'guest' }, introDone: true, level: 'A0', xp: 0, done: [], streak: 0, learned: [], levelDone: [], certName: 'محمد' })
    )}); 1`
  );
  await h.open(h.url('/'), 3600);
  await h.shot('try-00-home.png');
  // زائر جديد بلا حساب: الرابط المباشر لازم يفتح التجربة فوق بوابة التسجيل
  await h.evaluate(`localStorage.clear(); 1`);
  await h.open(h.url('/#/try'), 3600);
  await h.shot('try-00b-fresh-visitor.png');
  console.log('fresh visitor overlay:', await h.evaluate(`!!document.querySelector('.kt-root')`), 'gate under:', await h.evaluate(`!!document.querySelector('.name-gate')`));
  await h.evaluate(
    `localStorage.setItem('kalimni', ${JSON.stringify(
      JSON.stringify({ name: 'محمد', account: { type: 'guest' }, introDone: true, level: 'A0', xp: 0, done: [], streak: 0, learned: [], levelDone: [], certName: 'محمد' })
    )}); 1`
  );
  await h.open(h.url('/'), 3200);
  const hasCard = await h.evaluate(`!!document.querySelector('.k-try')`);
  console.log('home entry card:', hasCard);

  // ١) المدخل → الخطوة ١
  await h.evaluate(`document.querySelector('.k-try').click(); 1`);
  await h.sleep(2200);
  console.log('hash:', await h.evaluate(`location.hash`));
  await h.shot('try-01-step1.png');

  // ٢) الخطوة ٢: نركّب مايك وهمي (مولّد صوت) باش المسار يتصوّر كامل
  await h.evaluate(`document.querySelector('.kt-primary').click(); 1`);
  await h.sleep(700);
  await h.shot('try-02-step2-idle.png');
  await h.evaluate(
    `(async()=>{const ac=new (window.AudioContext||window.webkitAudioContext)();const osc=ac.createOscillator();const dst=ac.createMediaStreamDestination();osc.connect(dst);osc.start();navigator.mediaDevices.getUserMedia=async()=>dst.stream;return 1})()`
  );
  await h.evaluate(`document.querySelector('.kt-mic').click(); 1`);
  await h.sleep(2600);
  await h.shot('try-03-step2-recording.png');
  await h.evaluate(`document.querySelector('.kt-mic.on').click(); 1`);
  await h.sleep(2500);
  await h.shot('try-04-step2-done.png');
  console.log('verdict:', await h.evaluate(`(document.querySelector('.kt-verdict')||{}).textContent||''`));

  // ٣) النتيجة
  await h.evaluate(`document.querySelector('.kt-primary').click(); 1`);
  await h.sleep(900);
  await h.shot('try-05-step3-result.png');

  // ٤) البطاقة
  await h.evaluate(`document.querySelector('.kt-primary').click(); 1`);
  await h.sleep(5200);
  await h.shot('try-06-step4-card.png');
  const cardB64 = await h.evaluate(
    `(async()=>{const img=document.querySelector('.kt-card img');if(!img)return '';const b=await (await fetch(img.src)).blob();const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)})()`
  );
  if (cardB64) {
    const f = png('try-07-card.png', cardB64);
    const size = fs.statSync(f).size;
    console.log('card png:', f, Math.round(size / 1024) + 'KB');
  } else {
    console.log('card png: MISSING');
  }
  console.log('card size on canvas:', await h.evaluate(`(()=>{const i=document.querySelector('.kt-card img');return i?i.naturalWidth+'x'+i.naturalHeight:'-'})()`));
  console.log('errors:', await h.evaluate(`(window.__errs||[]).length`));
} finally {
  await h.close();
}
