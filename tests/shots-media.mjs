import { start } from './lib/harness.mjs';
import fs from 'node:fs';

const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const res = {};
try {
  const seed = { name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'Mohammed', account: { type: 'guest' }, introDone: true };
  await h.open(h.url('/'), 2500);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open(h.url('/'), 3400);

  const chips = (sel) => h.evaluate(`(()=>[...document.querySelectorAll('${sel} .chip')].map(c=>({label:c.innerText.replace(/\\s+/g,' ').trim(), locked:c.classList.contains('chip-locked'), hasLock:!!c.querySelector('svg')})))()`);
  const toast = () => h.evaluate(`(()=>{const t=document.querySelector('.toast');return t?t.innerText.trim():''})()`);
  const clickChip = (sel, label) => h.evaluate(`(()=>{const c=[...document.querySelectorAll('${sel} .chip')].find(x=>x.innerText.replace(/\\s+/g,' ').trim().startsWith('${label}'));if(!c)return 'no';c.click();return 'clicked'})()`);

  // 1) video library on a fresh A0 learner
  await h.evaluate(`location.hash='#videos'; 1`); await h.sleep(1800);
  res.videoChips = await chips('.video-levels');
  res.videoNote = await h.evaluate(`(()=>{const n=[...document.querySelectorAll('.k-videos .video-note')].map(x=>x.innerText.trim()).filter(Boolean);return n[0]||''})()`);
  await h.shot('media-video-locked.png');
  await clickChip('.video-levels', 'B1'); await h.sleep(900);
  res.videoToast = await toast();
  res.videoNoteAfter = await h.evaluate(`(()=>{const n=[...document.querySelectorAll('.k-videos .video-note')].map(x=>x.innerText.trim()).filter(Boolean);return n[0]||''})()`);
  res.videoCardsAfter = await h.evaluate(`document.querySelectorAll('.video-card').length`);
  await h.shot('media-video-locked-note.png');

  // 2) podcast library
  await h.evaluate(`location.hash='#podcasts'; 1`); await h.sleep(1800);
  res.podChips = await chips('.pod-levels');
  res.podNote = await h.evaluate(`(()=>{const n=[...document.querySelectorAll('.k-pods .pod-note')].map(x=>x.innerText.trim()).filter(Boolean);return n[0]||''})()`);
  await h.shot('media-pod-locked.png');
  await clickChip('.pod-levels', 'B1'); await h.sleep(900);
  res.podToast = await toast();
  res.podNoteAfter = await h.evaluate(`(()=>{const n=[...document.querySelectorAll('.k-pods .pod-note')].map(x=>x.innerText.trim()).filter(Boolean);return n[0]||''})()`);
  res.podCardsAfter = await h.evaluate(`document.querySelectorAll('.pod-card').length`);
  await h.shot('media-pod-locked-note.png');

  // 3) the unlocked level still shows and plays
  await clickChip('.pod-levels', 'A0'); await h.sleep(1200);
  res.podOpen = await h.evaluate(`(()=>{const cards=document.querySelectorAll('.pod-card').length;const first=document.querySelector('.pod-head');if(first)first.click();return cards})()`);
  await h.sleep(1000);
  res.podAudio = await h.evaluate(`(()=>{const a=document.querySelector('.k-pods audio');return a?a.getAttribute('src'):null})()`);
  await h.shot('media-pod-open.png');

  // 4) the lesson gate message, for a byte-for-byte comparison
  await h.evaluate(`location.hash='#learn'; 1`); await h.sleep(1800);
  res.lessonToast = await h.evaluate(`(()=>{const row=[...document.querySelectorAll('.k-lrow.locked')][0];if(!row)return 'no-locked-row';row.click();return 'clicked'})()`);
  await h.sleep(700);
  res.lessonToastText = await toast();
  res.sameAsLesson = res.videoToast === res.lessonToastText && res.podToast === res.lessonToastText;
} finally {
  await h.close();
}
fs.writeFileSync('/tmp/media-shots.json', JSON.stringify(res, null, 2));
console.log(JSON.stringify(res, null, 2));
