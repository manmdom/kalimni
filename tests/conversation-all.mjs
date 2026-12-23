// Walks every ready-made conversation (all six situations) to an ending, twice each:
// once always picking the first reply, once picking the last reply at the first turn.
// Checks each turn offers at least two replies, each line has a listen button, and
// an "ok" reply gives a soft hint (never "wrong"). Runs against out/.
import { start } from './lib/harness.mjs';

const h = await start({ root: 'out' });
const PROFILE = { name: 'محمد', xp: 0, done: [], level: 'A1', learned: [], streak: 0, levelDone: [], certName: 'Mohammed Mansour' };
const TITLES = ['في المقهى', 'في المطار', 'في التاكسي', 'في الفندق', 'في السوق', 'مقابلة عمل'];
const problems = [];
const report = [];

const openChat = async () => {
  await h.evaluate(`(()=>{const n=[...document.querySelectorAll('button,a')].find(x=>(x.textContent||'').trim()==='أدوات الذكاء');if(n)n.click();return 1})()`);
  await h.sleep(900);
  await h.evaluate(`(()=>{const t=[...document.querySelectorAll('button')].find(b=>(b.textContent||'').trim()==='محادثة');if(t)t.click();return 1})()`);
  await h.sleep(900);
};
const state = async () => h.evaluate(`(()=>{
  const choices=[...document.querySelectorAll('button.ai-choice')];
  const end=document.querySelector('.ai-conv-end');
  const line=(document.querySelector('.ai-msg.them .ai-msg-en')||{}).textContent||'';
  const say=document.querySelectorAll('.ai-say').length;
  const feedback=(document.querySelector('.ai-choice-feedback p')||{}).textContent||'';
  return {choices:choices.length, line:line.trim(), end:!!end, say:say,
    endText:end?end.textContent.replace(/\\s+/g,' ').trim():'', feedback:feedback.trim()};
})()`);
const pick = async (i) => h.evaluate(`(()=>{const c=[...document.querySelectorAll('button.ai-choice')][${i}];if(!c)return false;c.click();return true})()`);
const lastChoice = async () => h.evaluate(`(()=>{const a=[...document.querySelectorAll('button.ai-choice')];const c=a[a.length-1];if(!c)return false;c.click();return true})()`);
const cont = async () => h.evaluate(`(()=>{const b=[...document.querySelectorAll('.ai-choice-feedback button')][0];if(!b)return false;b.click();return true})()`);
const chip = async (title) => h.evaluate(`(()=>{const b=[...document.querySelectorAll('button.chip')].find(x=>(x.textContent||'').trim()===${JSON.stringify(title)});if(!b)return false;b.click();return true})()`);
const backToPicker = async () => h.evaluate(`(()=>{const b=[...document.querySelectorAll('button.text-button')].find(x=>(x.textContent||'').trim()==='موقف ثاني');if(!b)return false;b.click();return true})()`);

const walk = async (title, picker) => {
  let turns = 0; let endText = ''; let hint = ''; let minChoices = 99; let noSay = 0;
  for (let turn = 1; turn <= 12; turn += 1) {
    const s = await state();
    if (s.end) { endText = s.endText; break; }
    if (s.choices < minChoices) minChoices = s.choices;
    if (!s.say) noSay += 1;
    turns = turn;
    if (turn === 1) await picker(); else await pick(0);
    await h.sleep(420);
    const after = await state();
    if (after.feedback) {
      hint = after.feedback;
      if (/غلط|خطأ/.test(hint)) problems.push(`${title}: feedback says "wrong": ${hint}`);
    }
    await cont();
    await h.sleep(680);
  }
  if (!endText) problems.push(`${title}: the walk never reached an ending`);
  if (minChoices < 2) problems.push(`${title}: a turn offered fewer than two replies`);
  if (noSay) problems.push(`${title}: ${noSay} line(s) without a listen button`);
  return { title, turns, endText, hint, minChoices };
};

try {
  await h.open(h.url('/'));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(PROFILE))}); 1`);
  await h.open(h.url('/'), 3200);
  await openChat();

  for (const title of TITLES) {
    if (!(await chip(title))) { problems.push(`picker: no chip for «${title}»`); continue; }
    await h.sleep(900);
    const first = await walk(title, async () => pick(0));
    report.push({ ...first, path: 'first reply' });
    await backToPicker();
    await h.sleep(700);
    if (!(await chip(title))) { problems.push(`picker: «${title}» missing after finishing it`); continue; }
    await h.sleep(800);
    const second = await walk(title, lastChoice);
    report.push({ ...second, path: 'last reply' });
    await backToPicker();
    await h.sleep(700);
    if (title === 'في المقهى') await h.shot('conversation-all-cafe.png');
    if (title === 'مقابلة عمل') await h.shot('conversation-all-interview.png');
  }
} catch (e) {
  problems.push('harness: ' + e.message);
}

for (const r of report) console.log(`${r.title} · ${r.path}: ${r.turns} turns, min ${r.minChoices} choices -> ${r.endText.slice(0, 70)}`);
if (problems.length) {
  console.log('\nALL-CONVERSATION CHECK FAILED:');
  for (const p of problems) console.log('  - ' + p);
  process.exit(1);
}
console.log(`\nALL ${TITLES.length} CONVERSATIONS OK`);
process.exit(0);
