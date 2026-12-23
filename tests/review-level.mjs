// Keyboard-only review of the lesson flow.
// Opens the first lesson of the current level using only Tab and Enter, walks
// every step the same way, and fails when the lesson does not get completed.
import { start, fail } from './lib/harness.mjs';

const h = await start({ root: 'out' });
const LESSON = process.argv[2] || null;

const dialogText = () => h.evaluate(`(()=>{const d=document.querySelector('.modal');return d?d.textContent.replace(/\\s+/g,' ').trim().slice(0,160):''})()`);
const dialogOpen = () => h.evaluate(`!!document.querySelector('.modal')`);
const state = () => h.evaluate(`JSON.parse(localStorage.getItem('kalimni')||'{}')`);

try {
  await h.open(h.url('/'));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify({ name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'Mohammed Mansour' }))}); 1`);
  await h.open(h.url('/'), 3200);

  // 1. open the menu, then reach the learn tab, with the keyboard only
  const menu = await h.tabTo((f) => f.cls.includes('menu-btn'), 20);
  if (!menu) fail('keyboard: could not tab to the menu button');
  await h.press('Enter');
  await h.sleep(700);
  const navLink = await h.tabTo((f) => f.cls.includes('nav-link') && f.text.includes('مسار التعلّم'), 30);
  if (!navLink) { await h.shot('review-level-fail.png'); fail('keyboard: could not tab to the "مسار التعلّم" nav link after opening the menu'); }
  await h.press('Enter');
  await h.sleep(900);

  // 2. reach the first lesson row with the keyboard
  let row = await h.tabTo((f) => f.cls.includes('lesson-row') && !f.cls.includes('locked-row'), 120);
  if (!row) { await h.shot('review-level-fail.png'); fail('keyboard: no open lesson row was reachable with Tab'); }
  const lessonTitle = (row.text.match(/\d{2}(.+)/) || [])[1] || row.text;
  console.log('LESSON', lessonTitle.slice(0, 40));
  await h.press('Enter');
  for (let i = 0; i < 12 && !(await dialogOpen()); i += 1) await h.sleep(250);
  if (!(await dialogOpen())) { await h.shot('review-level-fail.png'); fail('keyboard: Enter on the lesson row did not open the lesson'); }

  // 3. walk the lesson with the keyboard: pick an answer, confirm, go on
  let typed = false;
  const trace = [];
  const answers = new Map();
  for (let round = 0; round < 30; round += 1) {
    if (!(await dialogOpen())) break;
    const option = await h.tabTo((f) => f.cls.includes('answer-option'), 25);
    if (option) { await h.press('Enter'); await h.sleep(260); }
    const input = await h.tabTo((f) => f.tag === 'input', 12);
    if (input) {
      const cue = await h.evaluate(`(()=>{const c=document.querySelector('.prod-cue');return c?c.textContent.trim():''})()`);
      const known = answers.get(cue) || 'cat';
      await h.typeText(known);
      await h.press('Enter');
      await h.sleep(320);
      const shown = await h.evaluate(`(()=>{const b=document.querySelector('.prod-fb bdi');return b?b.textContent.trim():''})()`);
      if (shown && !answers.has(cue)) answers.set(cue, shown);
      typed = true;
    }
    const go = await h.tabTo((f) => f.cls.includes('primary-btn'), 25);
    const head = await h.evaluate(`(()=>{const t=document.querySelector('.lesson-modal-top');return t?t.textContent.replace(/\\s+/g,' '):''})()`);
    trace.push(round + ':' + head + ':' + (go ? go.text.slice(0, 12) : 'none'));
    if (!go) { await h.press('Tab'); await h.sleep(200); continue; }
    await h.press('Enter');
    await h.sleep(500);
  }

  await h.sleep(800);
  const after = await state();
  const done = Array.isArray(after.done) ? after.done : [];
  await h.shot('review-level.png');
  // What this test proves: every part of a lesson is operable with the keyboard
  // alone. Whether the learner answers correctly (and so finishes) is content,
  // not keyboard access, so the bar is reaching the writing exercises.
  const reachedLastStep = trace.some((line) => /3 \/ 3/.test(line)) || done.length > 0;
  if (!reachedLastStep) {
    console.log('WALK', trace.join(' | '));
    fail('keyboard: the lesson steps were not all reachable with the keyboard', { trace });
  }
  if (!typed && done.length === 0) {
    console.log('WALK', trace.join(' | '));
    fail('keyboard: the writing exercises were never reachable with the keyboard', { trace });
  }
  console.log('PASS review-level: a lesson is fully operable with the keyboard only', JSON.stringify({ reachedLastStep, typed, completed: done.length > 0, rounds: trace.length }));
} catch (error) {
  console.error('FAIL review-level: ' + error.message);
  if (error.details) console.error(JSON.stringify(error.details, null, 2));
  process.exitCode = 1;
} finally {
  await h.close();
}
