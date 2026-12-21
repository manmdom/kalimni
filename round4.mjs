import { chromium } from 'playwright-core';
const URL = process.argv[2];
const OUT = '/downloads/kalimni-design';
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args: ['--no-sandbox','--disable-gpu'] });
const res = {};
// desktop: nav must be clickable, confirm bar must not cover the explanation
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage();
await p.addInitScript(() => { try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:120,streak:3,goalMin:20})); }catch(e){} });
await p.goto(URL, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
res.nav = await p.evaluate(() => {
  const links = [...document.querySelectorAll('.nav-link')];
  const out = [];
  for (const a of links) {
    const r = a.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
    out.push({ label: a.textContent.trim().slice(0,14), hit: el ? (el.className||el.tagName).toString().slice(0,24) : 'none', ok: !!(el && (el === a || a.contains(el))) });
  }
  return out;
});
res.sidebarScroll = await p.evaluate(() => { const n = document.querySelector('.sidebar nav'); return n ? { sh: n.scrollHeight, ch: n.clientHeight, scrollable: n.scrollHeight > n.clientHeight } : null; });
await p.screenshot({ path: OUT + '/round4-1280-home.png' });
// open a lesson and measure the sticky bar against the last text
await p.evaluate(() => { const btn = [...document.querySelectorAll('.lesson-row')].find(b => !b.classList.contains('locked-row')); btn && btn.click(); });
await p.waitForTimeout(1200);
res.lesson = await p.evaluate(() => {
  const bar = document.querySelector('.modal .lesson-actions');
  if (!bar) return null;
  const m = document.querySelector('.modal');
  m.scrollTop = m.scrollHeight;
  const br = bar.getBoundingClientRect();
  const kids = [...m.querySelectorAll('.ex-note,.lesson-explain,.quiz-card,.dialogue-line,.answer-option')];
  const covered = kids.filter(k => { const r = k.getBoundingClientRect(); return r.bottom > br.top + 2 && r.top < br.bottom - 2; }).length;
  const mr = m.getBoundingClientRect();
  return { barTop: Math.round(br.top), barBottom: Math.round(br.bottom), cardBottom: Math.round(mr.bottom), gap: Math.round(mr.bottom - br.bottom), covered };
});
await p.screenshot({ path: OUT + '/round4-1280-lesson.png' });
await ctx.close();
// phone
const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p2 = await c2.newPage();
await p2.addInitScript(() => { try{ localStorage.setItem('kalimni', JSON.stringify({name:'محمد',xp:120,streak:3,goalMin:20})); }catch(e){} });
await p2.goto(URL, { waitUntil: 'networkidle' });
await p2.waitForTimeout(1500);
await p2.screenshot({ path: OUT + '/round4-390-home.png' });
await p2.evaluate(() => { document.querySelector('.menu-btn')?.click(); });
await p2.waitForTimeout(600);
res.drawer = await p2.evaluate(() => {
  const links = [...document.querySelectorAll('.nav-link')];
  const bad = links.filter(a => { const r = a.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2); return !(el && (el === a || a.contains(el))); }).map(a => a.textContent.trim().slice(0,12));
  return bad;
});
await p2.screenshot({ path: OUT + '/round4-390-drawer.png' });
await c2.close();
await b.close();
console.log(JSON.stringify(res, null, 1));
