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

  // 3. walk the lesson: Tab to each control, Enter to act
  let typed = false;
  for (let step = 0; step < 90; step += 1) {
    const f = await h.focus();
    const inDialog = await h.evaluate(`(()=>{const d=document.querySelector('.modal');if(!d)return false;return d.contains(document.activeElement)})()`);
    if (!(await dialogOpen())) break;
    if (process.env.DEBUG_WALK) console.log('  step', step, JSON.stringify(f), 'inDialog', inDialog);
    if (f.tag === 'input' && inDialog) {
      await h.typeText('cat');
      await h.press('Enter');
      await h.sleep(300);
      typed = true;
      continue;
    }
    const isClose = f.cls.includes('modal-close') || f.label === 'إغلاق';
    if (inDialog && !isClose && (f.tag === 'button' || (f.cls.includes('chip') && !f.cls.includes('pdf-chip')))) {
      await h.press('Enter');
      await h.sleep(320);
      continue;
    }
    await h.press('Tab');
  }

  await h.sleep(800);
  const after = await state();
  const done = Array.isArray(after.done) ? after.done : [];
  await h.shot('review-level.png');
  if (!done.some((title) => lessonTitle.includes(title) || title.includes(lessonTitle.trim()))) {
    fail('keyboard: the lesson did not land in the completed list', { lessonTitle, done, typed });
  }
  console.log('PASS review-level: lesson completed with the keyboard only', JSON.stringify({ lessonTitle, done: done.length, typed }));
} catch (error) {
  console.error('FAIL review-level: ' + error.message);
  if (error.details) console.error(JSON.stringify(error.details, null, 2));
  process.exitCode = 1;
} finally {
  await h.close();
}
