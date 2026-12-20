import { chromium } from '/tmp/kalimni/node_modules/playwright-core/index.mjs';
const BASE = 'https://manmdom.github.io/kalimni/';
const issues = [];
const shots = '/tmp/review/';
const add = (kind, where, detail) => issues.push({ kind, where, detail: String(detail).slice(0, 300) });

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ar' });
const p = await ctx.newPage();
p.on('console', m => { if (m.type() === 'error') add('console', p.url().replace(BASE, '/'), m.text()); });
p.on('pageerror', e => add('pageerror', p.url().replace(BASE, '/'), e.message));
p.on('requestfailed', r => add('requestfailed', r.url().replace(BASE, '/'), r.failure()?.errorText));
p.on('response', r => { if (r.status() >= 400) add('http' + r.status(), r.url().replace(BASE, '/'), r.url()); });

const clickText = (t, exact = true) => p.evaluate(([tt, ex]) => {
  const els = [...document.querySelectorAll('button,a,[role=button],.goal-edit,.lesson-row,.scenario,.video-card,.task-row,.answer-option')];
  const el = els.find(e => { const s = (e.textContent || '').trim(); return ex ? s === tt : s.includes(tt); });
  if (!el) return false; el.click(); return true;
}, [t, exact]);
const tab = async (label, name) => {
  const ok = await clickText(label);
  if (!ok) add('nav', label, 'nav button not found');
  await p.waitForTimeout(700);
  await p.screenshot({ path: shots + name + '.png', fullPage: false });
  return ok;
};
const bodyText = () => p.evaluate(() => document.body.innerText.length);

await p.goto(BASE, { waitUntil: 'networkidle' });
await p.waitForTimeout(800);

// --- installability via CDP
const cdp = await ctx.newCDPSession(p);
try {
  const mf = await cdp.send('Page.getAppManifest');
  const inst = await cdp.send('Page.getInstallabilityErrors');
  const parsed = mf.parsed || {};
  console.log('MANIFEST url:', mf.url, '| errors:', (mf.errors || []).map(e => e.message).join('; ') || 'none');
  console.log('MANIFEST parsed:', JSON.stringify({ name: parsed.name, short_name: parsed.short_name, start_url: parsed.startUrl || parsed.start_url, display: parsed.display, icons: (parsed.icons || []).length, theme: parsed.themeColor || parsed.theme_color, bg: parsed.backgroundColor || parsed.background_color }));
  console.log('INSTALLABILITY errors:', JSON.stringify(inst.installabilityErrors || []));
} catch (e) { console.log('CDP error', e.message); }
try { const ev = await cdp.send('Page.getManifestIcons'); console.log('MANIFEST icon bytes:', ev.primaryIcon ? 'present' : 'none'); } catch { }

// --- tabs
const tabs = [['الرئيسية', 'r-home'], ['مسار التعلّم', 'r-levels'], ['المفردات', 'r-vocab'], ['الاستماع', 'r-listening'], ['المحادثة', 'r-dialogues'], ['مكتبة الفيديو', 'r-videos'], ['تحديد المستوى', 'r-placement'], ['إنجازاتي', 'r-achievements']];
for (const [label, name] of tabs) { await tab(label, name); if (await bodyText() < 200) add('empty', label, 'page body text under 200 chars'); }

// --- all 30 lessons
await tab('مسار التعلّم', 'r-levels');
let completed = 0, blocked = [];
for (let i = 0; i < 32; i++) {
  const res = await p.evaluate(() => {
    const rows = [...document.querySelectorAll('.lesson-row')];
    const next = rows.find(r => !r.className.includes('completed'));
    if (!next) return { done: true };
    const locked = next.className.includes('locked-row');
    const label = next.querySelector('.lesson-info b')?.textContent || '?';
    if (!locked) next.click();
    return { done: false, locked, label };
  });
  if (res.done) break;
  if (res.locked) { blocked.push(res.label); add('locked', 'lesson', 'row still locked: ' + res.label); break; }
  await p.waitForTimeout(350);
  const state = await p.evaluate(() => {
    const m = document.querySelector('.lesson-modal, .done-modal');
    if (!m) return 'no-modal';
    if ((m.textContent || '').includes('الدرس قيد الإعداد')) return 'missing';
    return 'lesson';
  });
  if (state === 'missing') { add('missing-content', 'lesson', res.label); await clickText('رجوع', false); await p.waitForTimeout(200); break; }
  if (state === 'no-modal') { add('no-modal', 'lesson', res.label); break; }
  // walk steps
  for (let s = 0; s < 12; s++) {
    const last = await p.evaluate(() => {
      const btn = [...document.querySelectorAll('.lesson-modal .primary-btn.full')].pop();
      const opts = [...document.querySelectorAll('.lesson-modal .quiz-card .answer-option')];
      if (!btn) return 'nobtn';
      if (opts.length) opts[0].click();
      return btn.textContent.includes('كمّل الدرس') ? 'last' : 'next';
    });
    if (last === 'nobtn') { add('lesson-ui', res.label, 'no primary button in lesson modal'); break; }
    await p.waitForTimeout(120);
    const clicked = await p.evaluate(() => { const btn = [...document.querySelectorAll('.lesson-modal .primary-btn.full')].pop(); if (btn) { btn.click(); return true; } return false; });
    if (!clicked) break;
    await p.waitForTimeout(200);
    if (last === 'last') break;
  }
  await p.waitForTimeout(250);
  const doneShown = await p.evaluate(() => !!document.querySelector('.done-modal'));
  if (!doneShown) add('lesson-finish', res.label, 'no done modal after finishing');
  await clickText('كمّل رحلتك', false);
  await p.waitForTimeout(250);
  completed++;
}
console.log('LESSONS completed in this run:', completed, '| stuck at:', blocked.join(',') || 'none');
await p.screenshot({ path: shots + 'r-levels-after.png' });
const progress = await p.evaluate(() => [...document.querySelectorAll('.progress-label')].map(e => e.textContent));
console.log('LEVEL progress labels:', progress.join(' | '));

// --- vocabulary: 25 cards, audio each
await tab('المفردات', 'r-vocab');
const audioReq = [];
p.on('response', r => { if (r.url().includes('/audio/')) audioReq.push(r.status() + ' ' + r.url().split('/').pop()); });
for (let i = 0; i < 25; i++) {
  await p.evaluate(() => { const c = document.querySelector('.flashcard'); if (c) c.click(); });
  await p.waitForTimeout(120);
  await p.evaluate(() => { const b = document.querySelector('.audio-btn'); if (b) b.click(); });
  await p.waitForTimeout(220);
  const btn = ['صعبة · بكرة', 'عرفتها · ٣ أيام', 'سهلة · أسبوع'][i % 3];
  const ok = await clickText(btn, false);
  if (!ok) add('vocab', 'review button', 'missing ' + btn);
  await p.waitForTimeout(120);
}
const badAudio = audioReq.filter(x => !x.startsWith('200'));
console.log('VOCAB audio requests:', audioReq.length, '| non-200:', badAudio.length, badAudio.slice(0, 5).join(','));

// --- listening: all 15
await tab('الاستماع', 'r-listening');
for (let i = 0; i < 15; i++) {
  await p.evaluate(() => { const b = document.querySelector('.play-large'); if (b) b.click(); });
  await p.waitForTimeout(250);
  await p.evaluate(() => { const o = [...document.querySelectorAll('.quiz-card .answer-option')]; if (o[0]) o[0].click(); });
  await p.waitForTimeout(200);
  const ok = await clickText('الجملة التالية', false);
  if (!ok) add('listening', 'next', 'no next button');
  await p.waitForTimeout(150);
}
const badAudio2 = audioReq.filter(x => !x.startsWith('200'));
console.log('AUDIO requests total:', audioReq.length, '| non-200:', badAudio2.length, badAudio2.slice(0, 8).join(','));

// --- dialogues: open all
await tab('المحادثة', 'r-dialogues');
const dlgCount = await p.evaluate(() => document.querySelectorAll('.scenario').length);
for (let i = 0; i < dlgCount; i++) {
  const opened = await p.evaluate(i => { const s = [...document.querySelectorAll('.scenario')][i]; if (!s) return false; s.click(); return true; }, i);
  await p.waitForTimeout(300);
  if (!opened) { add('dialogue', 'scenario', 'scenario ' + i + ' missing'); continue; }
  const has = await p.evaluate(() => !!document.querySelector('.dialogue-lines'));
  if (!has) add('dialogue', 'lines', 'no dialogue lines for card ' + i);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => (x.textContent || '').includes('جرّب دورك')); if (b) b.click(); });
  await p.waitForTimeout(250);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => (x.textContent || '').includes('شوف الجملة واسمعها')); if (b) b.click(); });
  await p.waitForTimeout(250);
  const closed = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => (x.textContent || '').includes('رجوع للحوار كامل')); if (b) b.click(); return true; });
  await p.waitForTimeout(150);
  await p.evaluate(() => { const b = document.querySelector('.modal-close, .close-btn'); if (b) b.click(); });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
}
console.log('DIALOGUES:', dlgCount);
await p.screenshot({ path: shots + 'r-dialogues-end.png' });

// --- videos
await tab('مكتبة الفيديو', 'r-videos');
const vid = await p.evaluate(() => ({ cards: document.querySelectorAll('.video-card').length, iframes: document.querySelectorAll('iframe').length, text: document.body.innerText.slice(0, 120) }));
console.log('VIDEOS:', JSON.stringify(vid));

// --- placement
await tab('تحديد المستوى', 'r-placement');
for (let i = 0; i < 20; i++) {
  const hasQ = await p.evaluate(() => !!document.querySelector('.placement-card'));
  if (!hasQ) break;
  await p.evaluate(() => { const o = [...document.querySelectorAll('.placement-card .answer-option')]; if (o[0]) o[0].click(); });
  await p.waitForTimeout(120);
  const ok = await clickText('التالي', false);
  if (!ok) break;
  await p.waitForTimeout(250);
}
const placeDone = await p.evaluate(() => !!document.querySelector('.placement-result'));
console.log('PLACEMENT finished:', placeDone);
if (!placeDone) add('placement', 'flow', 'did not reach the result screen in 18 answers');
await p.screenshot({ path: shots + 'r-placement-end.png' });

// --- profile + name
await tab('الرئيسية', 'r-home');
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.className.includes('avatar') || (x.textContent || '').trim() === 'ص'); if (b) b.click(); });
await p.waitForTimeout(400);
const prof = await p.evaluate(() => document.body.innerText.includes('شنو تحب نناديك'));
console.log('PROFILE modal:', prof);
if (prof) {
  await p.fill('.name-input', 'محمد');
  await clickText('حفظ', false);
  await p.waitForTimeout(300);
  const nameShown = await p.evaluate(() => document.body.innerText.includes('محمد'));
  console.log('NAME persisted in UI:', nameShown);
  if (!nameShown) add('profile', 'name', 'name not reflected on dashboard');
}
await p.reload({ waitUntil: 'networkidle' });
const afterReload = await p.evaluate(() => ({ name: document.body.innerText.includes('محمد'), xp: (document.body.innerText.match(/(\d+)\s*XP/) || [])[0] }));
console.log('AFTER RELOAD:', JSON.stringify(afterReload));

// --- dark mode across tabs
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.querySelector('svg.lucide-moon, svg.lucide-sun') || x.className.includes('theme')); if (b) b.click(); });
await p.waitForTimeout(400);
const isDark = await p.evaluate(() => document.documentElement.classList.contains('dark') || document.body.classList.contains('dark'));
console.log('DARK applied:', isDark);
for (const [label, name] of tabs) { await tab(label, 'd-' + name); }
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.querySelector('svg.lucide-moon, svg.lucide-sun') || x.className.includes('theme')); if (b) b.click(); });

await ctx.close();

// --- offline
const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'ar' });
const p2 = await ctx2.newPage();
const offIssues = [];
p2.on('pageerror', e => offIssues.push('pageerror ' + e.message));
await p2.goto(BASE, { waitUntil: 'networkidle' });
await p2.waitForTimeout(1500);
await ctx2.setOffline(true);
const offTabs = [['الرئيسية', 'o-home'], ['مسار التعلّم', 'o-levels'], ['المفردات', 'o-vocab'], ['الاستماع', 'o-listening'], ['المحادثة', 'o-dialogues'], ['مكتبة الفيديو', 'o-videos'], ['تحديد المستوى', 'o-placement'], ['إنجازاتي', 'o-achievements']];
await p2.reload({ waitUntil: 'domcontentloaded' }).catch(e => offIssues.push('reload ' + e.message));
await p2.waitForTimeout(1200);
console.log('OFFLINE reload text length:', await p2.evaluate(() => document.body.innerText.length));
for (const [label, name] of offTabs) {
  const ok = await p2.evaluate(t => { const els = [...document.querySelectorAll('button,a,[role=button]')]; const el = els.find(e => (e.textContent || '').trim() === t); if (el) { el.click(); return true; } return false; }, label);
  await p2.waitForTimeout(500);
  const len = await p2.evaluate(() => document.body.innerText.length);
  await p2.screenshot({ path: shots + name + '.png' });
  if (!ok) offIssues.push('nav missing offline: ' + label);
  if (len < 150) offIssues.push('thin page offline: ' + label + ' (' + len + ')');
}
// offline lesson open
await p2.evaluate(() => { const els = [...document.querySelectorAll('button')]; const el = els.find(e => (e.textContent || '').trim() === 'مسار التعلّم'); if (el) el.click(); });
await p2.waitForTimeout(500);
await p2.evaluate(() => { const r = document.querySelector('.lesson-row'); if (r) r.click(); });
await p2.waitForTimeout(700);
const offLesson = await p2.evaluate(() => ({ modal: !!document.querySelector('.lesson-modal'), audio: [...document.querySelectorAll('.ex-en button')].length }));
await p2.screenshot({ path: shots + 'o-lesson.png' });
console.log('OFFLINE lesson modal:', JSON.stringify(offLesson));
console.log('OFFLINE issues:', offIssues.length, offIssues.slice(0, 10).join(' | '));
await ctx2.setOffline(false);
await b.close();

console.log('=== ISSUES (' + issues.length + ')');
const seen = new Set();
for (const i of issues) { const k = i.kind + '|' + i.detail; if (seen.has(k)) continue; seen.add(k); console.log('-' + i.kind + ' @' + i.where + ': ' + i.detail); }
