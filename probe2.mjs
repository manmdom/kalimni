import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 950 }, locale: 'ar' })).newPage();
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.goto('http://127.0.0.1:8822/kalimni/', { waitUntil: 'networkidle' });
await p.evaluate(() => localStorage.setItem('kalimni', JSON.stringify({ level: 'A2', name: 'محمد' })));
await p.reload({ waitUntil: 'networkidle' });
await p.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await p.waitForTimeout(300);
const rows = p.locator('.catalog-level').nth(2).locator('.lesson-row');
await rows.first().click();
await p.waitForTimeout(400);
console.log('modal?', await p.locator('.modal').count(), JSON.stringify((await p.locator('.modal').first().innerText().catch(()=>'none')).slice(0,80)));
for (let s = 0; s < 3; s++) {
  const opts = p.locator('.modal .quiz-opt, .modal .option');
  const n = await opts.count();
  console.log('step', s, 'opts', n);
  if (!n) break;
  // click correct via data attribute if present
  const corr = p.locator('.modal .quiz-opt.correct, .modal .option.correct');
  await opts.first().click(); await p.waitForTimeout(120);
  const btns = p.locator('.lesson-modal .primary-btn');
  await btns.first().click(); await p.waitForTimeout(200);
}
console.log('after steps, modal text:', JSON.stringify((await p.locator('.modal').first().innerText().catch(()=>'none')).slice(0,200)));
console.log('classes:', await p.locator('.modal').first().getAttribute('class').catch(()=>'?'));
const prim = p.locator('.modal .primary-btn');
console.log('primary btns', await prim.count());
await prim.first().click().catch(e=>console.log('clickerr', e.message));
await p.waitForTimeout(600);
console.log('after primary:', JSON.stringify((await p.locator('.modal').first().innerText().catch(()=>'none')).slice(0,200)));
console.log('has lesson-modal-top?', await p.locator('.modal .lesson-modal-top').count());
await b.close();
