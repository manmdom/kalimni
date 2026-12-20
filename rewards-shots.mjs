import { chromium } from '/tmp/kalimni/node_modules/playwright-core/index.mjs';
const BASE = 'https://manmdom.github.io/kalimni/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ar' });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
const clickText = (t, exact = true) => p.evaluate(([tt, ex]) => {
  const els = [...document.querySelectorAll('button,a,[role=button],.goal-edit,.lesson-row')];
  const el = els.find(e => { const s = (e.textContent || '').trim(); return ex ? s === tt : s.includes(tt); });
  if (!el) return false; el.click(); return true;
}, [t, exact]);

// wait for the new build
let live = false;
for (let i = 0; i < 8; i++) {
  await p.goto(BASE, { waitUntil: 'networkidle' });
  const has = await p.evaluate(async () => {
    const els = [...document.querySelectorAll('button')];
    const a = els.find(e => (e.textContent || '').trim() === 'إنجازاتي');
    if (a) a.click();
    await new Promise(r => setTimeout(r, 600));
    return !!document.querySelector('.level-badge');
  });
  if (has) { live = true; break; }
  console.log('not live yet, wait', i);
  await p.waitForTimeout(12000);
}
console.log('NEW BUILD LIVE:', live);

// installability + manifest facts
const cdp = await ctx.newCDPSession(p);
try {
  const mf = await cdp.send('Page.getAppManifest');
  const inst = await cdp.send('Page.getInstallabilityErrors');
  const parsed = mf.parsed || {};
  console.log('MANIFEST:', mf.url);
  console.log('  name:', parsed.name, '| start_url:', parsed.startUrl, '| scope:', parsed.scope, '| display:', parsed.display);
  console.log('  icons:', (parsed.icons || []).map(i => (i.sizes || '') + ' ' + (i.purpose || 'any') + ' ' + (i.src || '')).join(' , '));
  console.log('  errors:', (mf.errors || []).map(e => e.message).join('; ') || 'none');
  console.log('INSTALLABILITY:', JSON.stringify(inst.installabilityErrors || []));
} catch (e) { console.log('cdp err', e.message); }
const swInfo = await p.evaluate(async () => {
  const r = await navigator.serviceWorker.getRegistration();
  return { registered: !!r, active: !!(r && r.active), scope: r && r.scope, controlled: !!navigator.serviceWorker.controller };
});
console.log('SW:', JSON.stringify(swInfo));

// fresh state
await p.evaluate(() => localStorage.removeItem('kalimni'));
await p.goto(BASE, { waitUntil: 'networkidle' });
await p.waitForTimeout(600);

// set name
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => (x.textContent || '').trim() === 'ص' || x.className.includes('avatar')); if (b) b.click(); });
await p.waitForTimeout(500);
if (await p.$('.name-input')) { await p.fill('.name-input', 'محمد'); await clickText('حفظ', false); }
await p.waitForTimeout(400);

// complete A0's five lessons
await clickText('مسار التعلّم'); await p.waitForTimeout(600);
for (let n = 0; n < 6; n++) {
  const res = await p.evaluate(() => {
    const rows = [...document.querySelectorAll('.lesson-row')];
    const next = rows.find(r => !r.className.includes('completed'));
    if (!next) return { done: true };
    next.click(); return { done: false, label: next.querySelector('.lesson-info b')?.textContent };
  });
  if (res.done) break;
  await p.waitForTimeout(400);
  for (let s = 0; s < 10; s++) {
    const last = await p.evaluate(() => {
      const opts = [...document.querySelectorAll('.lesson-modal .quiz-card .answer-option')];
      const btn = [...document.querySelectorAll('.lesson-modal .primary-btn.full')].pop();
      if (opts.length) opts[0].click();
      return btn ? btn.textContent.includes('كمّل الدرس') : 'nobtn';
    });
    if (last === 'nobtn') break;
    await p.waitForTimeout(120);
    await p.evaluate(() => { const btn = [...document.querySelectorAll('.lesson-modal .primary-btn.full')].pop(); if (btn) btn.click(); });
    await p.waitForTimeout(220);
    if (last === 'last') break;
  }
  await p.waitForTimeout(400);
  const kind = await p.evaluate(() => document.querySelector('.levelup-modal') ? 'levelup' : document.querySelector('.done-modal') ? 'done' : 'none');
  console.log('lesson', n + 1, res.label, '->', kind);
  if (kind === 'levelup') {
    await p.waitForTimeout(400);
    await p.screenshot({ path: '/tmp/shots2/20-levelup.png' });
    await clickText('شهادتك', false);
    await p.waitForTimeout(700);
    await p.screenshot({ path: '/tmp/shots2/21-certificate.png' });
    // save as image works?
    const dl = p.waitForEvent('download', { timeout: 4000 }).catch(() => null);
    await clickText('حفظ الشهادة كصورة', false);
    const d = await dl;
    if (d) { await d.saveAs('/tmp/shots2/cert-download.png'); console.log('certificate download saved'); } else console.log('certificate download FAILED');
    await p.evaluate(() => { const b = document.querySelector('.modal-close'); if (b) b.click(); });
    await p.waitForTimeout(300);
    await p.screenshot({ path: '/tmp/shots2/22-path-complete.png' });
    break;
  }
  await clickText('كمّل رحلتك', false);
  await p.waitForTimeout(300);
}

// achievements
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => (e.textContent || '').trim() === 'إنجازاتي'); if (b) b.click(); });
await p.waitForTimeout(700);
await p.screenshot({ path: '/tmp/shots2/23-achievements.png' });

// goal card + edit
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => (e.textContent || '').trim() === 'الرئيسية'); if (b) b.click(); });
await p.waitForTimeout(700);
const goal = await p.$('.goal-card');
if (goal) await goal.screenshot({ path: '/tmp/shots2/24-goal-card.png' });
await p.evaluate(() => { const g = document.querySelector('.goal-edit'); if (g) g.click(); });
await p.waitForTimeout(500);
await p.screenshot({ path: '/tmp/shots2/25-goal-edit.png' });
await clickText('30 دقيقة', false);
await p.waitForTimeout(500);
if (goal) { const g2 = await p.$('.goal-card'); if (g2) await g2.screenshot({ path: '/tmp/shots2/26-goal-30.png' }); }
console.log('GOAL TEXT:', await p.evaluate(() => document.querySelector('.goal-card')?.innerText.replace(/\n/g, ' | ')));

// mobile nav visible?
console.log('ERRORS:', errs.length, errs.slice(0, 6).join(' ;; '));
await b.close();
