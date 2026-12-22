// Keyboard-only review of the homework gate: open a lesson's homework with the
// keyboard, answer the order and writing items with the keyboard only, and fail
// unless the homework reaches its result screen and gets recorded.
import { start, fail } from './lib/harness.mjs';

const h = await start({ root: 'out' });
let exitCode = 0;

const dialogOpen = () => h.evaluate(`!!document.querySelector('.modal')`);
const dialogText = () => h.evaluate(`(()=>{const d=document.querySelector('.modal');return d?d.textContent.replace(/\\s+/g,' ').trim():''})()`);
const state = () => h.evaluate(`JSON.parse(localStorage.getItem('kalimni')||'{}')`);

try {
  await h.open(h.url('/'));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify({ name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M' }))}); 1`);
  await h.open(h.url('/'), 3200);

  // reach the learn tab, then the homework button of the first lesson
  const menu = await h.tabTo((f) => f.cls.includes('menu-btn'), 20);
  if (!menu) fail('keyboard: the menu button is not reachable');
  await h.press('Enter');
  await h.sleep(600);
  const nav = await h.tabTo((f) => f.cls.includes('nav-link') && f.text.includes('مسار التعلّم'), 30);
  if (!nav) fail('keyboard: the learn tab is not reachable');
  await h.press('Enter');
  await h.sleep(900);

  // open the first lesson's homework with the keyboard
  const hwButton = await h.tabTo((f) => f.text.trim() === 'الواجب', 120);
  if (!hwButton) { await h.shot('review-gate-fail.png'); fail('keyboard: no homework button was reachable with Tab'); }
  await h.press('Enter');
  for (let i = 0; i < 12 && !(await dialogOpen()); i += 1) await h.sleep(250);
  if (!(await dialogOpen())) { await h.shot('review-gate-fail.png'); fail('keyboard: Enter on «الواجب» did not open the homework'); }
  await h.sleep(400);
  console.log('HOMEWORK', (await dialogText()).slice(0, 90));

  // walk it: order chips, choice options, typed answers, then the confirm button
  let usedChips = false;
  let usedTyping = false;
  const trace = [];
  for (let round = 0; round < 30; round += 1) {
    if (!(await dialogOpen())) break;
    const text = await dialogText();
    if (/النتيجة|خلصت|نتيجتك|من \\d/.test(text) && !/تأكّد|التالي/.test(text)) break;

    const chip = await h.tabTo((f) => f.cls.includes('chip') && !f.cls.includes('pdf-chip'), 30);
    if (chip) { await h.press('Enter'); await h.sleep(180); usedChips = true; }

    const option = await h.tabTo((f) => f.cls.includes('answer-option'), 25);
    if (option) { await h.press('Enter'); await h.sleep(180); }

    const input = await h.tabTo((f) => f.tag === 'input', 12);
    if (input) {
      await h.typeText('cat');
      await h.press('Enter');
      await h.sleep(260);
      usedTyping = true;
    }

    const go = await h.tabTo((f) => f.cls.includes('primary-btn'), 25);
    trace.push((go ? go.text.slice(0, 12) : 'none'));
    if (!go) { await h.press('Tab'); await h.sleep(180); continue; }
    await h.press('Enter');
    await h.sleep(420);
  }

  await h.sleep(600);
  const after = await state();
  const homework = after.hw || {};
  const recorded = Object.keys(homework).length > 0;
  const result = await dialogText();
  await h.shot('review-gate.png');

  if (!usedChips) { console.log('WALK', trace.join(' | ')); fail('keyboard: the order chips were never reachable with the keyboard', { trace }); }
  if (!usedTyping) { console.log('WALK', trace.join(' | ')); fail('keyboard: the writing field was never reachable with the keyboard', { trace }); }
  if (!recorded) { console.log('WALK', trace.join(' | ')); fail('keyboard: the homework result was not recorded', { result: result.slice(0, 120) }); }
  console.log('PASS review-gate: order and writing homework done with the keyboard only', JSON.stringify({ usedChips, usedTyping, recorded, rounds: trace.length }));
} catch (error) {
  console.error('FAIL review-gate: ' + error.message);
  if (error.details) console.error(JSON.stringify(error.details, null, 2));
  exitCode = 1;
} finally {
  await h.close();
}
process.exit(exitCode);
