// Tests the homework gate end to end: fail -> locked, pass -> unlocked, two fails -> remediation must be passed.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const LV = 'A0';
const data = JSON.parse(fs.readFileSync(`content/levels/${LV.toLowerCase()}.json`, 'utf8'));
const BASE = process.env.BASE || 'http://127.0.0.1:8822/kalimni/';
const issues = [];
const notes = [];
const add = (k, w, d) => issues.push({ k, w, d: String(d).slice(0, 240) });

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 950 }, locale: 'ar' });
const p = await ctx.newPage();
p.on('pageerror', (e) => add('pageerror', p.url(), e.message));

await p.goto(BASE, { waitUntil: 'networkidle' });
await p.evaluate((lv) => localStorage.setItem('kalimni', JSON.stringify({ level: lv, name: 'محمد' })), LV);
await p.reload({ waitUntil: 'networkidle' });
await p.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await p.waitForTimeout(300);

const block = p.locator('.catalog-level').first();
const row = (i) => block.locator('.lesson-row').nth(i);
const locked = async (i) => (await row(i).getAttribute('class')).includes('locked-row');

async function completeLesson(idx) {
  const L = data.lessons[idx];
  await row(idx).click();
  await p.waitForSelector('.lesson-modal', { timeout: 8000 });
  for (let s = 0; s < L.steps.length; s++) {
    const S = L.steps[s];
    const opts = p.locator('.lesson-modal .answer-option');
    await opts.nth(S.quiz.correct).click();
    await p.waitForTimeout(60);
    await p.locator('.lesson-modal .primary-btn').click();
    await p.waitForTimeout(80);
  }
  await p.waitForSelector('.done-modal', { timeout: 5000 });
}

async function homework(items, correct) {
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    if (it.type === 'order') {
      const words = correct ? it.answer.split(' ') : [...it.answer.split(' ')].reverse();
      for (const w of words) {
        const chip = p.locator('.modal .chip', { hasText: new RegExp('^' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first();
        await chip.click();
        await p.waitForTimeout(30);
      }
    } else {
      const pick = correct ? it.answer : it.options.find((o) => o !== it.answer);
      await p.locator('.modal .answer-option', { hasText: pick }).first().click();
      await p.waitForTimeout(30);
    }
    await p.locator('.modal .primary-btn').click(); // تحقّق
    await p.waitForTimeout(120);
    await p.locator('.modal .primary-btn').click(); // التالي / شوف النتيجة
    await p.waitForTimeout(120);
  }
  return p.locator('.modal').innerText();
}

// ---------- 1. clean learner: fail, stays locked; pass, opens ----------
const L1 = data.lessons[0];
await completeLesson(0);
const hw1 = JSON.parse(fs.readFileSync('content/generated/homework.json', 'utf8'))[L1.title];
await p.locator('.done-modal .primary-btn').click(); // افتح الواجب
await p.waitForSelector('.modal .lesson-modal-top', { timeout: 5000 });
let res = await homework(hw1, false);
if (!/قريب|حاول مرة ثانية/.test(res)) add('hw', L1.title, 'failing homework did not show a fail result: ' + res.slice(0, 80));
await p.locator('.dialogue-actions button').first().click(); // حفظ المحاولة
await p.waitForTimeout(300);
const lockedAfterFail = await locked(1);
if (!lockedAfterFail) add('gate', 'lesson 2', 'lesson 2 unlocked after a failed homework');
notes.push('after failing homework: lesson 2 locked = ' + lockedAfterFail);

// retry and pass
await p.locator('.done-modal .primary-btn').count().catch(() => 0);
await p.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await p.waitForTimeout(200);
await row(0).click();
await p.waitForSelector('.lesson-modal', { timeout: 5000 });
// lesson already done: walk it again quickly to reach the done modal
for (let s = 0; s < L1.steps.length; s++) {
  await p.locator('.lesson-modal .answer-option').nth(L1.steps[s].quiz.correct).click();
  await p.waitForTimeout(50);
  await p.locator('.lesson-modal .primary-btn').click();
  await p.waitForTimeout(70);
}
await p.locator('.done-modal .primary-btn').click();
await p.waitForSelector('.modal .lesson-modal-top', { timeout: 5000 });
res = await homework(hw1, true);
if (!/نجحت في الواجب/.test(res)) add('hw', L1.title, 'passing homework did not show a pass: ' + res.slice(0, 80));
await p.locator('.dialogue-actions button').first().click(); // كمّل
await p.waitForTimeout(300);
const openAfterPass = !(await locked(1));
if (!openAfterPass) add('gate', 'lesson 2', 'lesson 2 still locked after passing homework');
notes.push('after passing homework: lesson 2 unlocked = ' + openAfterPass);

// ---------- 2. two fails -> remediation must itself be passed ----------
const L2 = data.lessons[1];
await completeLesson(1);
const hw2 = JSON.parse(fs.readFileSync('content/generated/homework.json', 'utf8'))[L2.title];
for (let attempt = 0; attempt < 2; attempt++) {
  await p.locator('.done-modal .primary-btn').click();
  await p.waitForSelector('.modal .lesson-modal-top', { timeout: 5000 });
  await homework(hw2, false);
  const hasRem = await p.locator('.modal .primary-btn.full', { hasText: 'افتح اختبار المراجعة' }).count();
  if (attempt === 1 && !hasRem) add('gate', 'remediation', 'no remediation check offered after two fails');
  if (attempt === 0) {
    await p.locator('.dialogue-actions button').first().click();
    await p.waitForTimeout(200);
    if (!(await locked(2))) add('gate', 'lesson 3', 'lesson 3 unlocked after one failed attempt');
    // reopen the same lesson to attempt again
    await row(1).click();
    await p.waitForSelector('.lesson-modal', { timeout: 5000 });
    for (let s = 0; s < L2.steps.length; s++) {
      await p.locator('.lesson-modal .answer-option').nth(L2.steps[s].quiz.correct).click();
      await p.waitForTimeout(50);
      await p.locator('.lesson-modal .primary-btn').click();
      await p.waitForTimeout(70);
    }
  }
}
// second fail result screen: open remediation
await p.locator('.modal .primary-btn.full', { hasText: 'افتح اختبار المراجعة' }).click();
await p.waitForTimeout(300);
await p.waitForSelector('.modal .lesson-modal-top', { timeout: 5000 });
const remTag = await p.locator('.modal .lesson-modal-top .tag').innerText();
if (!remTag.includes('اختبار المراجعة')) add('gate', 'remediation', 'remediation modal did not open: ' + remTag);
const remAnswers = [
  ...(L2.patterns || []).slice(0, 2).map((x) => x.ar),
  ...(L2.words || []).slice(0, 3).map((x) => x.ar),
];
// fail the remediation first: pick a wrong option each time
for (let k = 0; k < remAnswers.length; k++) {
  const opts = await p.locator('.modal .answer-option').allInnerTexts();
  const wrong = opts.find((o) => o.trim() !== remAnswers[k]);
  await p.locator('.modal .answer-option', { hasText: wrong }).first().click();
  await p.waitForTimeout(40);
  await p.locator('.modal .primary-btn').click();
  await p.waitForTimeout(90);
  await p.locator('.modal .primary-btn').click();
  await p.waitForTimeout(90);
}
let remText = await p.locator('.modal').innerText();
if (!/حاول مرة ثانية/.test(remText)) add('gate', 'remediation', 'failed remediation did not fail: ' + remText.slice(0, 80));
await p.locator('.dialogue-actions button').first().click(); // حفظ المحاولة
await p.waitForTimeout(300);
const lockedAfterRemFail = await locked(2);
if (!lockedAfterRemFail) add('gate', 'lesson 3', 'lesson 3 unlocked after a FAILED remediation check');
notes.push('after failing remediation: lesson 3 locked = ' + lockedAfterRemFail);

// now pass the remediation
await p.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await p.waitForTimeout(200);
await row(1).click();
await p.waitForSelector('.lesson-modal', { timeout: 5000 });
for (let s = 0; s < L2.steps.length; s++) {
  await p.locator('.lesson-modal .answer-option').nth(L2.steps[s].quiz.correct).click();
  await p.waitForTimeout(50);
  await p.locator('.lesson-modal .primary-btn').click();
  await p.waitForTimeout(70);
}
await p.locator('.done-modal .primary-btn').click();
await p.waitForSelector('.modal .lesson-modal-top', { timeout: 5000 });
await homework(hw2, false);
await p.locator('.modal .primary-btn.full', { hasText: 'افتح اختبار المراجعة' }).click();
await p.waitForTimeout(300);
for (let k = 0; k < remAnswers.length; k++) {
  await p.locator('.modal .answer-option', { hasText: remAnswers[k] }).first().click();
  await p.waitForTimeout(40);
  await p.locator('.modal .primary-btn').click();
  await p.waitForTimeout(90);
  await p.locator('.modal .primary-btn').click();
  await p.waitForTimeout(90);
}
remText = await p.locator('.modal').innerText();
if (!/نجحت في اختبار المراجعة/.test(remText)) add('gate', 'remediation', 'passing remediation did not pass: ' + remText.slice(0, 80));
await p.locator('.dialogue-actions button').first().click();
await p.waitForTimeout(300);
const openAfterRemPass = !(await locked(2));
if (!openAfterRemPass) add('gate', 'lesson 3', 'lesson 3 still locked after passing the remediation check');
notes.push('after passing remediation: lesson 3 unlocked = ' + openAfterRemPass);

// ---------- 3. patterns tab ----------
await p.locator('.nav-link', { hasText: 'الأنماط' }).first().click();
await p.waitForTimeout(400);
const chips = await p.locator('.vocab-controls .chip').allInnerTexts();
const a0Chip = chips.find((c) => c.includes('A0')) || '';
if (!a0Chip.includes('60')) add('patterns', 'chip', 'A0 chip does not show 60: ' + a0Chip);
await p.locator('.vocab-controls .chip', { hasText: 'A0' }).first().click();
await p.waitForTimeout(200);
const front = await p.locator('.word-main').innerText();
if (!front.trim()) add('patterns', 'card', 'pattern card empty');
await p.locator('.flashcard').click();
await p.waitForTimeout(150);
const back = await p.locator('.flashcard').innerText();
if (!/استخدمه/.test(back)) add('patterns', 'card', 'flipped pattern card has no usage line');
await p.locator('.review-actions button').nth(1).click();
await p.waitForTimeout(200);
await p.screenshot({ path: '/tmp/review/A0-patterns.png' });

// ---------- 4. PDF link ----------
await p.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await p.waitForTimeout(200);
await row(0).click();
await p.waitForSelector('.lesson-modal', { timeout: 5000 });
const href = await p.locator('.lesson-modal a').first().getAttribute('href');
const r = await ctx.request.get(new URL(href, BASE).toString());
if (r.status() !== 200) add('pdf', href, 'PDF link returned ' + r.status());
notes.push('pdf link ' + href + ' -> ' + r.status());
await p.locator('.modal-close').first().click();

await b.close();
console.log(JSON.stringify({ issues, notes }, null, 2));
