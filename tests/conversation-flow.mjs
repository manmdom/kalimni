// Walks the ready-made branching conversation: every turn offers at least two
// replies, a pick changes the next line, feedback is a mark plus a hint (never
// "wrong"), and each path reaches an ending. Runs against out/.
import { start, fail } from './lib/harness.mjs';

const h = await start({ root: 'out' });
const PROFILE = { name: 'محمد', xp: 0, done: [], level: 'A1', learned: [], streak: 0, levelDone: [], certName: 'Mohammed Mansour' };
const problems = [];
const log = [];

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
  const feedback=(document.querySelector('.ai-choice-feedback p')||{}).textContent||'';
  return {choices:choices.length, line:line.trim(), end:!!end, endText:end?end.textContent.replace(/\\s+/g,' ').trim():'', feedback:feedback.trim()};
})()`);
const pick = async (i) => h.evaluate(`(()=>{const c=[...document.querySelectorAll('button.ai-choice')][${i}];if(!c)return false;c.click();return true})()`);
const cont = async () => h.evaluate(`(()=>{const b=[...document.querySelectorAll('.ai-choice-feedback button')][0];if(!b)return false;b.click();return true})()`);

try {
  await h.open(h.url('/'));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(PROFILE))}); 1`);
  await h.open(h.url('/'), 3200);
  await openChat();

  const chip = await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button.chip')].find(x=>(x.textContent||'').trim()==='في المقهى');if(!b)return false;b.click();return true})()`);
  if (!chip) problems.push('chat: the «في المقهى» scenario chip is missing');
  await h.sleep(900);

  let s = await state();
  log.push({ turn: 1, ...s });
  if (s.choices < 2) problems.push('turn 1: fewer than two choices');

  // an "ok" reply must show a hint, not "wrong"
  await pick(1);
  await h.sleep(500);
  s = await state();
  if (!s.feedback) problems.push('feedback: picking a reply showed no feedback');
  if (/غلط|خطأ/.test(s.feedback)) problems.push('feedback: uses the word "wrong" instead of a hint: ' + s.feedback);
  await cont();
  await h.sleep(700);

  // walk the coffee path: always the first (best) reply
  for (let turn = 2; turn <= 8; turn += 1) {
    s = await state();
    log.push({ turn, ...s });
    if (s.end) break;
    if (s.choices < 2) { problems.push(`turn ${turn}: fewer than two choices`); break; }
    await pick(0);
    await h.sleep(400);
    await cont();
    await h.sleep(700);
  }
  s = await state();
  if (!s.end) problems.push('the coffee path never reached an ending');
  else if (!s.endText) problems.push('the ending screen is empty');

  // restart, then take the tea path (third choice at the first turn)
  await h.evaluate(`(()=>{const b=[...document.querySelectorAll('.ai-conv-end button')][0];if(b)b.click();return 1})()`);
  await h.sleep(800);
  await pick(2);
  await h.sleep(400);
  await cont();
  await h.sleep(700);
  let reachedTea = false;
  for (let i = 0; i < 6; i += 1) {
    const st = await state();
    if (st.end) { reachedTea = /شاي/.test(st.endText); break; }
    if (st.choices < 2) break;
    await pick(0);
    await h.sleep(350);
    await cont();
    await h.sleep(600);
  }
  if (!reachedTea) problems.push('the tea path did not reach its own ending');
  await h.shot('conversation-cafe.png');
} catch (e) {
  problems.push('harness: ' + e.message);
}

for (const l of log) console.log(`turn ${l.turn}: ${l.choices} choices · ${l.line.slice(0, 48)}${l.end ? ' · END' : ''}`);
if (problems.length) {
  console.log('\nCONVERSATION CHECK FAILED:');
  for (const p of problems) console.log('  - ' + p);
  process.exit(1);
}
console.log('\nCONVERSATION OK');
process.exit(0);
