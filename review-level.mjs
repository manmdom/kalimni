// Walks one level end to end in a real browser against a local build.
// Usage: node review-level.mjs A0 [--shots /tmp/review]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const LV = process.argv[2] || 'A0';
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '/tmp/review';
const BASE = process.env.BASE || 'http://127.0.0.1:8822/kalimni/';
const data = JSON.parse(fs.readFileSync(`content/levels/${LV.toLowerCase()}.json`, 'utf8'));
const HW = JSON.parse(fs.readFileSync('content/generated/homework.json', 'utf8'));
const ORDER = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];
const idx = ORDER.indexOf(LV);

const issues = [];
const notes = [];
const add = (kind, where, detail) => issues.push({ kind, where, detail: String(detail).slice(0, 300) });
fs.mkdirSync(SHOTS, { recursive: true });

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 950 }, locale: 'ar' });
const p = await ctx.newPage();
p.on('console', (m) => { if (m.type() === 'error') add('console', p.url().replace(BASE, '/'), m.text()); });
p.on('pageerror', (e) => add('pageerror', p.url().replace(BASE, '/'), e.message));
p.on('requestfailed', (r) => { if (!r.url().includes('favicon')) add('requestfailed', r.url().replace(BASE, '/'), r.failure()?.errorText); });
const badResponses = [];
p.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('favicon')) badResponses.push(r.status() + ' ' + r.url().replace(BASE, '/')); });

await p.goto(BASE, { waitUntil: 'networkidle' });
await p.evaluate((lv) => localStorage.setItem('kalimni', JSON.stringify({ level: lv, name: 'محمد' })), LV);
await p.reload({ waitUntil: 'networkidle' });

const nav = async (label) => {
  const link = p.locator('.nav-link', { hasText: label }).first();
  await link.click();
  await p.waitForTimeout(200);
};

// ---------- lessons ----------
await nav('مسار التعلّم');
const block = p.locator('.catalog-level').nth(idx);
if (!(await block.count())) add('layout', 'learn', 'level block missing');
const head = await block.locator('.catalog-head').innerText().catch(() => '');
if (!head.includes(LV)) add('layout', 'learn', `level block ${idx} does not show ${LV}: ${head.slice(0, 60)}`);
await p.screenshot({ path: path.join(SHOTS, `${LV}-learn.png`), fullPage: false });

const rows = block.locator('.lesson-row');
const rowCount = await rows.count();
if (rowCount !== data.lessons.length) add('lessons', 'learn', `expected ${data.lessons.length} rows, found ${rowCount}`);

let stepsWalked = 0;
const START = parseInt(process.env.START || '0', 10);
const COUNT = parseInt(process.env.COUNT || String(data.lessons.length), 10);
for (let i = START; i < Math.min(data.lessons.length, START + COUNT); i++) {
  console.error(`[review] lesson ${i + 1}/${data.lessons.length}`);
  const L = data.lessons[i];
  const row = rows.nth(i);
  const rowText = await row.innerText();
  if (!rowText.includes(L.title)) add('lessons', `row ${i + 1}`, `expected "${L.title}", got "${rowText.replace(/\n/g, ' | ').slice(0, 80)}"`);
  if (!rowText.includes(String(L.minutes))) add('lessons', `row ${i + 1}`, `minutes ${L.minutes} not shown`);
  const clicked = await row.click({ timeout: 4000 }).then(() => true).catch(() => false);
  if (!clicked) { add('lessons', L.title, 'row is locked, could not open'); continue; }
  await p.waitForSelector('.lesson-modal', { timeout: 8000 }).catch(() => null);
  const modalTag = await p.locator('.lesson-modal-top .tag').innerText().catch(() => '');
  if (!modalTag.includes(LV)) {
    const body = await p.locator('.modal').innerText().catch(() => 'no modal');
    add('lesson', L.title, `modal did not open with the lesson: "${body.replace(/\n/g, ' | ').slice(0, 120)}"`);
    await p.locator('.modal-close').first().click().catch(() => {});
    await p.waitForTimeout(150);
    continue;
  }

  for (let s = 0; s < L.steps.length; s++) {
    const S = L.steps[s];
    const h2 = await p.locator('.lesson-modal h2').first().innerText();
    if (h2.trim() !== S.title) add('lesson', L.title, `step ${s + 1}: heading "${h2}" != "${S.title}"`);
    const goal = await p.locator('.lesson-goal').innerText();
    if (goal.trim() !== L.goal) add('lesson', L.title, `step ${s + 1}: goal mismatch`);
    const exRows = p.locator('.lesson-explain .ex-row');
    const exCount = await exRows.count();
    if (exCount !== S.examples.length) add('lesson', L.title, `step ${s + 1}: ${exCount} examples, expected ${S.examples.length}`);
    for (let e = 0; e < S.examples.length; e++) {
      const t = await exRows.nth(e).innerText();
      if (!t.includes(S.examples[e].en)) add('lesson', L.title, `step ${s + 1}: example ${e + 1} english missing`);
      if (!t.includes(S.examples[e].ar)) add('lesson', L.title, `step ${s + 1}: example ${e + 1} arabic missing`);
    }
    const note = await p.locator('.ex-note').innerText();
    if (note.trim() !== S.note) add('lesson', L.title, `step ${s + 1}: note mismatch`);
    const q = await p.locator('.quiz-card h3').innerText();
    if (q.trim() !== S.quiz.q) add('lesson', L.title, `step ${s + 1}: quiz question "${q.slice(0, 40)}" != "${S.quiz.q.slice(0, 40)}"`);
    const opts = p.locator('.lesson-modal .answer-option');
    const optCount = await opts.count();
    if (optCount !== S.quiz.opts.length) add('lesson', L.title, `step ${s + 1}: ${optCount} options, expected ${S.quiz.opts.length}`);
    const correctText = S.quiz.opts[S.quiz.correct];
    // click a wrong option first, confirm it is marked wrong, then the right one
    const wrongIdx = (S.quiz.correct + 1) % S.quiz.opts.length;
    await opts.nth(wrongIdx).click();
    await p.waitForTimeout(80);
    const wrongClass = await opts.nth(wrongIdx).getAttribute('class');
    if (!wrongClass.includes('wrong')) add('lesson', L.title, `step ${s + 1}: wrong answer not marked wrong`);
    const whyNo = await p.locator('.quiz-why').innerText().catch(() => '');
    if (!whyNo.includes(S.quiz.why)) add('lesson', L.title, `step ${s + 1}: explanation missing after wrong answer`);
    await opts.nth(S.quiz.correct).click();
    await p.waitForTimeout(80);
    const okClass = await opts.nth(S.quiz.correct).getAttribute('class');
    if (!okClass.includes('correct')) add('lesson', L.title, `step ${s + 1}: correct answer "${correctText}" not marked correct`);
    const whyOk = await p.locator('.quiz-why').innerText().catch(() => '');
    if (!whyOk.includes('صح')) add('lesson', L.title, `step ${s + 1}: no "صح" confirmation`);
    if (s === 0 && i === 0) await p.screenshot({ path: path.join(SHOTS, `${LV}-lesson-step.png`) });
    const next = p.locator('.lesson-modal .primary-btn');
    await next.click();
    await p.waitForTimeout(150);
    stepsWalked++;
  }
  // after the last step the app shows the done modal
  const doneText = await p.locator('.modal').innerText().catch(() => '');
  if (!/XP|أحسنت|كمّلت|خلصت/.test(doneText)) add('lesson', L.title, `completion modal not shown: "${doneText.slice(0, 60)}"`);
  const doneBtn = p.locator('.done-modal .primary-btn');
  if (await doneBtn.count()) {
    await doneBtn.first().click();
  } else {
    const lvUp = p.locator('.modal .primary-btn');
    if (await lvUp.count()) { await lvUp.first().click(); await p.waitForTimeout(300); }
    const close = p.locator('.modal-close');
    if (await close.count()) { await close.first().click().catch(() => {}); await p.waitForTimeout(200); }
  }
  const hwOpened = await p.waitForSelector('.modal .lesson-modal-top', { timeout: 8000 }).then(() => true).catch(() => false);
  if (!hwOpened) {
    add('homework', L.title, 'homework modal did not open after completion: ' + (await p.locator('.modal').first().innerText().catch(() => 'no modal')).replace(/\n/g, ' ').slice(0, 120));
    await p.locator('.modal-close').first().click().catch(() => {});
    await p.waitForTimeout(150);
    continue;
  }
  for (const it of HW[L.title] || []) {
    if (it.type === 'order') {
      const words = it.answer.split(' ');
      for (let wi = 0; wi < words.length; wi++) {
        const w = words[wi];
        const chips = p.locator('.modal .chip');
        const n = await chips.count();
        let clicked = false;
        for (let ci = 0; ci < n; ci++) {
          const t = (await chips.nth(ci).innerText()).trim();
          if (t === w) { await chips.nth(ci).click(); clicked = true; break; }
        }
        if (!clicked) add('homework', L.title, 'order chip missing for word ' + w);
        await p.waitForTimeout(20);
      }
    } else {
      await p.locator('.modal .answer-option').filter({ hasText: it.answer }).first().click();
      await p.waitForTimeout(20);
    }
    await p.locator('.modal .primary-btn').click();
    await p.waitForTimeout(60);
    await p.locator('.modal .primary-btn').click();
    await p.waitForTimeout(60);
  }
  const hwText = await p.locator('.modal').innerText();
  if (!/نجحت في الواجب/.test(hwText)) { add('homework', L.title, 'homework did not pass during the walk: ' + hwText.replace(/\n/g, ' | ').slice(0, 200)); console.error('[hw-fail] ' + L.title + ' :: ' + hwText.replace(/\n/g, ' | ').slice(0, 300)); }
  await p.locator('.dialogue-actions button').first().click();
  await p.waitForTimeout(250);
  if (await p.locator('.modal').count()) { await p.locator('.modal-close').first().click().catch(() => {}); await p.waitForTimeout(150); }
  // level-up modal appears when the level is finished
  if (await p.locator('.modal').count()) {
    const lvText = await p.locator('.modal').innerText().catch(() => '');
    notes.push(`after lesson ${i + 1}: extra modal "${lvText.replace(/\n/g, ' ').slice(0, 60)}"`);
    await p.locator('.modal-close').first().click().catch(() => {});
    await p.waitForTimeout(120);
  }
}
notes.push(`walked ${stepsWalked} lesson steps`);

// ---------- vocabulary ----------
await nav('المفردات');
const chips = p.locator('.vocab-controls .chip');
const chipTexts = await chips.allInnerTexts();
if (!chipTexts.some((t) => t.includes(LV))) add('vocab', 'chips', `no ${LV} chip: ${chipTexts.join(' / ')}`);
const lvChip = chips.filter({ hasText: LV }).first();
await lvChip.click();
await p.waitForTimeout(300);
const counter = await p.locator('.card-top').innerText();
const lvWords = data.lessons.reduce((n, l) => n + l.words.length, 0);
if (!counter.includes(String(lvWords))) add('vocab', 'counter', `expected ${lvWords} words, card shows "${counter}"`);
const firstWord = data.lessons[0].words[0];
const front = await p.locator('.word-main').innerText();
if (!front.includes(firstWord.en)) add('vocab', 'card', `first card "${front}" != "${firstWord.en}"`);
await p.locator('.flashcard').click();
await p.waitForTimeout(200);
const back = await p.locator('.flashcard').innerText();
if (!back.includes(firstWord.ar) || !back.includes(firstWord.example)) add('vocab', 'card', 'flipped card missing meaning/example');
await p.screenshot({ path: path.join(SHOTS, `${LV}-vocab.png`) });

// ---------- listening ----------
await nav('الاستماع');
const lChips = p.locator('.vocab-controls .chip');
const lLv = lChips.filter({ hasText: LV }).first();
await lLv.click();
await p.waitForTimeout(300);
const tag = await p.locator('.listen-card .tag').innerText();
if (!tag.includes(LV)) add('listening', 'tag', `tag "${tag}" does not show ${LV}`);
const listenItem = data.lessons[0].listening;
// play and confirm the mp3 loads
const [resp] = await Promise.all([
  p.waitForResponse((r) => r.url().includes('/audio/') && r.url().endsWith('.mp3'), { timeout: 8000 }).catch(() => null),
  p.locator('.play-large').click(),
]);
if (!resp) add('listening', 'audio', 'no mp3 request fired on play');
else if (resp.status() >= 400) add('listening', 'audio', `mp3 ${resp.status()} ${resp.url().split('/').pop()}`);
const lOpts = p.locator('.quiz-card .answer-option');
const lTexts = await lOpts.allInnerTexts();
const correctPos = lTexts.findIndex((t) => t.trim() === listenItem.ar);
if (correctPos < 0) add('listening', 'quiz', `correct meaning "${listenItem.ar}" not among options: ${lTexts.join(' | ')}`);
else {
  await lOpts.nth(correctPos).click();
  await p.waitForTimeout(200);
  const cls = await lOpts.nth(correctPos).getAttribute('class');
  if (!cls.includes('correct')) add('listening', 'quiz', 'correct option not marked correct');
}
await p.screenshot({ path: path.join(SHOTS, `${LV}-listening.png`) });

// ---------- dialogues ----------
await nav('المحادثة');
const cards = p.locator('.scenario');
const cardCount = await cards.count();
if (cardCount < data.lessons.length) add('dialogues', 'grid', `${cardCount} cards, expected ${data.lessons.length}`);
const d0 = data.lessons[0].dialogue;
const card0 = cards.filter({ hasText: d0.title }).first();
if (!(await card0.count())) add('dialogues', 'grid', `card "${d0.title}" not found`);
else {
  await card0.click();
  await p.waitForSelector('.dialogue-lines', { timeout: 5000 });
  const lines = await p.locator('.dialogue-line').count();
  if (lines !== d0.lines.length) add('dialogues', d0.title, `${lines} lines, expected ${d0.lines.length}`);
  const body = await p.locator('.modal').innerText();
  if (!body.includes(d0.lines[0][0]) || !body.includes(d0.lines[0][1])) add('dialogues', d0.title, 'first line en/ar missing');
  await p.screenshot({ path: path.join(SHOTS, `${LV}-dialogue.png`) });
  await p.locator('.dialogue-actions button').nth(1).click();
  const roleBox = await p.waitForSelector('.role-box', { timeout: 5000 }).catch(() => null);
  if (!roleBox) add('dialogues', d0.title, 'role practice did not open');
  else {
    const roleModal = await p.locator('.modal').innerText();
    if (!roleModal.includes('دورك')) add('dialogues', d0.title, 'role practice without turn counter');
    const showBtn = p.locator('.role-actions button').first();
    await showBtn.click();
    await p.waitForTimeout(250);
    const shown = await p.locator('.role-box').innerText();
    if (!shown.includes(d0.lines[1][0])) add('dialogues', d0.title, 'role practice does not reveal the English line');
  }
  await p.locator('.modal-close').first().click();
}

// ---------- mobile check ----------
const m = await ctx.newPage();
await m.setViewportSize({ width: 390, height: 844 });
await m.goto(BASE, { waitUntil: 'networkidle' });
await m.evaluate((lv) => localStorage.setItem('kalimni', JSON.stringify({ level: lv, name: 'محمد' })), LV);
await m.reload({ waitUntil: 'networkidle' });
await m.locator('.menu-btn').click().catch(() => {});
await m.waitForTimeout(300);
await m.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await m.waitForTimeout(400);
await m.screenshot({ path: path.join(SHOTS, `${LV}-learn-phone.png`) });
await m.close();

// ---------- report ----------
await b.close();
if (badResponses.length) badResponses.forEach((r) => add('http', 'network', r));
console.log(JSON.stringify({ level: LV, issues, notes }, null, 2));
