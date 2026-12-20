import { chromium } from 'playwright-core';
import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync('content/levels/a2.json', 'utf8'));
const HW = JSON.parse(fs.readFileSync('content/generated/homework.json', 'utf8'));
const BASE = process.env.BASE || 'http://127.0.0.1:8822/kalimni/';
const issues = [];
const notes = [];
const add = (k, w, d) => issues.push({ k, w, d: String(d).slice(0, 240) });

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 950 }, locale: 'ar' })).newPage();
p.on('pageerror', (e) => add('pageerror', p.url(), e.message));

await p.goto(BASE, { waitUntil: 'networkidle' });
await p.evaluate(() => localStorage.setItem('kalimni', JSON.stringify({ level: 'A2', name: 'محمد' })));
await p.reload({ waitUntil: 'networkidle' });
await p.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await p.waitForTimeout(300);
const block = p.locator('.catalog-level').nth(2);
const row = (i) => block.locator('.lesson-row').nth(i);
const locked = async (i) => (await row(i).getAttribute('class')).includes('locked-row');

async function walkSteps(idx) {
  const L = data.lessons[idx];
  await row(idx).click();
  await p.waitForSelector('.lesson-modal', { timeout: 8000 });
  for (let s = 0; s < L.steps.length; s++) {
    await p.locator('.lesson-modal .answer-option').nth(L.steps[s].quiz.correct).click();
    await p.waitForTimeout(50);
    await p.locator('.lesson-modal .primary-btn').click();
    await p.waitForTimeout(70);
  }
  await p.waitForSelector('.done-modal', { timeout: 6000 });
}

async function doHomework(items, nCorrect) {
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    const good = k < nCorrect;
    if (it.type === 'order') {
      const words = good ? it.answer.split(' ') : [...it.answer.split(' ')].reverse();
      for (const w of words) {
        const chip = p.locator('.modal .chip', { hasText: new RegExp('^' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first();
        await chip.click();
        await p.waitForTimeout(25);
      }
    } else {
      const pick = good ? it.answer : it.options.find((o) => o !== it.answer);
      await p.locator('.modal .answer-option', { hasText: pick }).first().click();
      await p.waitForTimeout(25);
    }
    await p.locator('.modal .primary-btn').click();
    await p.waitForTimeout(90);
    await p.locator('.modal .primary-btn').click();
    await p.waitForTimeout(90);
  }
  return p.locator('.modal').innerText();
}

for (let i = 0; i < 3; i++) {
  await walkSteps(i);
  await p.locator('.done-modal .primary-btn').click();
  await p.waitForSelector('.modal .lesson-modal-top', { timeout: 6000 });
  const items = HW[data.lessons[i].title];
  const res = await doHomework(items, items.length);
  if (!/نجحت في الواجب/.test(res)) add('setup', data.lessons[i].title, 'homework did not pass: ' + res.replace(/\n/g, ' | ').slice(0, 100));
  await p.locator('.dialogue-actions button').first().click();
  await p.waitForTimeout(200);
}
notes.push('lesson 4 locked before test: ' + (await locked(3)));

const L4 = data.lessons[3];
notes.push('lesson 4 title: ' + L4.title);
await walkSteps(3);
await p.locator('.done-modal .primary-btn').click();
const opened = await p.waitForSelector('.modal .lesson-modal-top', { timeout: 6000 }).then(() => true).catch(() => false);
const modalText = await p.locator('.modal').innerText();
if (!opened || /قيد الإعداد/.test(modalText)) add('colon', L4.title, 'homework did not open for a colon title: ' + modalText.replace(/\n/g, ' | ').slice(0, 120));
const header = await p.locator('.modal .lesson-modal-top').first().innerText().catch(() => '');
notes.push('homework header: ' + header.replace(/\n/g, ' | ').slice(0, 60));
const hw4 = HW[L4.title];
notes.push('items in homework: ' + hw4.length);
notes.push('first item options: ' + JSON.stringify(hw4[0].options));

let res = await doHomework(hw4, 4);
const failedAt4 = /حاول مرة ثانية|قريب/.test(res);
if (!failedAt4) add('threshold', L4.title, '4/7 did not fail: ' + res.replace(/\n/g, ' | ').slice(0, 100));
notes.push('4/7 result: ' + (failedAt4 ? 'fail (correct)' : 'NOT failed'));
await p.locator('.dialogue-actions button').first().click();
await p.waitForTimeout(250);
notes.push('lesson 5 locked after 4/7: ' + (await locked(4)));

await walkSteps(3);
await p.locator('.done-modal .primary-btn').click();
await p.waitForSelector('.modal .lesson-modal-top', { timeout: 6000 });
res = await doHomework(hw4, 5);
const passedAt5 = /نجحت في الواجب/.test(res);
if (!passedAt5) add('threshold', L4.title, '5/7 did not pass: ' + res.replace(/\n/g, ' | ').slice(0, 100));
notes.push('5/7 result: ' + (passedAt5 ? 'pass (correct)' : 'NOT passed'));
await p.locator('.dialogue-actions button').first().click();
await p.waitForTimeout(250);
const open5 = !(await locked(4));
if (!open5) add('gate', 'lesson 5', 'lesson 5 still locked after 5/7 pass');
notes.push('lesson 5 unlocked after 5/7: ' + open5);

await row(4).click();
await p.waitForSelector('.lesson-modal', { timeout: 6000 });
const t5 = await p.locator('.lesson-modal-top .tag').innerText().catch(() => '');
notes.push('lesson 5 modal tag: ' + t5);

console.log(JSON.stringify({ issues, notes }, null, 2));
await b.close();
