import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 950 }, locale: 'ar' })).newPage();
await p.goto('http://127.0.0.1:8822/kalimni/', { waitUntil: 'networkidle' });
await p.evaluate(() => localStorage.setItem('kalimni', JSON.stringify({ level: 'A2', name: 'محمد' })));
await p.reload({ waitUntil: 'networkidle' });
await p.locator('.nav-link', { hasText: 'مسار التعلّم' }).first().click();
await p.waitForTimeout(400);
const blocks = p.locator('.catalog-level');
console.log('blocks', await blocks.count());
for (let i = 0; i < await blocks.count(); i++) {
  console.log(i, JSON.stringify((await blocks.nth(i).locator('.catalog-head').innerText()).slice(0, 50)), 'rows', await blocks.nth(i).locator('.lesson-row').count());
}
await b.close();
