// Screenshots for the quiz-grounding audit: five lessons from five levels, each showing the
// lesson's homework items as the learner sees them (question + the sentence it is built on).
import { start } from './lib/harness.mjs';

const OUT = '/downloads/kalimni-quiz-audit';
const h = await start({ root: 'out', outDir: OUT });

const lessons = [
  ['A0', 'أهلاً وسهلاً'],
  ['A1', 'عائلتي وأصدقائي'],
  ['A2', 'الخطط القادمة'],
  ['B1', 'التجربة والوقت المحدد'],
  ['C1', 'الأسئلة غير المباشرة'],
];

await h.open(h.url('/'));
await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify({
  name: 'محمد', xp: 200, streak: 2, done: [], level: 'A0', learned: [], levelDone: [], certName: 'Mohammed',
  openLevels: ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'], introDone: true, placementFinished: true,
}))}); 1`);
await h.open(h.url('/'), 3500);

const click = (sel) => h.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;e.click();return true})()`);

// go to the learn tab
await h.evaluate(`(()=>{const a=[...document.querySelectorAll('a,button')].find(x=>x.textContent.trim().includes('مسار التعلّم'));if(a)a.click();return !!a})()`);
await h.sleep(1500);

let n = 0;
for (const [lvl, title] of lessons) {
  const ok = await h.evaluate(`(()=>{
    const rows=[...document.querySelectorAll('.k-lrow-txt b')];
    const b=rows.find(x=>x.textContent.trim()===${JSON.stringify(title)});
    if(!b) return 'no-row';
    const row=b.closest('button')||b.parentElement;
    const card=row.parentElement;
    const tool=[...card.querySelectorAll('.k-tool')].find(x=>x.textContent.includes('الواجب'));
    if(!tool) return 'no-tool';
    tool.click(); return 'ok';
  })()`);
  if (ok !== 'ok') { console.log('MISS', lvl, title, ok); continue; }
  await h.sleep(1200);
  const info = await h.evaluate(`(()=>{const m=document.querySelector('.modal');if(!m)return null;
    const txt=(s)=>{const e=m.querySelector(s);return e?e.textContent.trim():''};
    return {tag:txt('.tag'),head:txt('h2'),sentence:txt('.ex-note'),opts:[...m.querySelectorAll('.answer-option')].map(x=>x.textContent.trim()),counter:txt('.lesson-modal-top span[dir="ltr"]')}})()`);
  console.log(lvl, JSON.stringify(info));
  n += 1;
  await h.shot(`hw-${n}-${lvl}.png`);
  await h.evaluate(`(()=>{const c=document.querySelector('.modal .modal-close');if(c)c.click();return 1})()`);
  await h.sleep(500);
}

// one lesson step quiz for the same evidence on the in-lesson question
await h.evaluate(`(()=>{
  const rows=[...document.querySelectorAll('.k-lrow-txt b')];
  const b=rows.find(x=>x.textContent.trim()==='أهلاً وسهلاً');
  if(b){(b.closest('button')||b.parentElement).click();return 1}return 0})()`);
await h.sleep(1200);
console.log('STEP', JSON.stringify(await h.evaluate(`(()=>{const m=document.querySelector('.modal');if(!m)return null;
  const t=(s)=>{const e=m.querySelector(s);return e?e.textContent.trim():''};
  return {step:t('.ls-banner-txt h2'),ex:[...m.querySelectorAll('.ls-example-head b')].map(x=>x.textContent.trim()),q:t('.ls-quiz h3'),opts:[...m.querySelectorAll('.ls-opt')].map(x=>x.textContent.trim())}})()`)));
await h.shot('lesson-step-A0.png');
console.log('SHOTS', n + 1);
process.exit(0);
