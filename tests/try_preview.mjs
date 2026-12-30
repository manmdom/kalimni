import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const out = {};
async function waitFor(expr, ms = 10000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await h.evaluate(expr)) return true; await h.sleep(300); } return false; }
try {
  const seed = { name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M', account: { type: 'guest' }, introDone: true };
  await h.open('https://try-60s.kalimni.pages.dev/', 4000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  await h.open('https://try-60s.kalimni.pages.dev/', 7000);
  await h.sleep(2500);
  out.home = await h.evaluate(`(()=>({h1:document.querySelector('h1')?.textContent||'', cta:!!document.querySelector('.k-try'), ctaText:(document.querySelector('.k-try')?.innerText||'').replace(/\\n+/g,' | ').slice(0,120)}))()`);
  await h.shot('try-home.png');
  await h.open('https://try-60s.kalimni.pages.dev/#/try', 7000);
  await h.sleep(2500);
  out.try = await h.evaluate(`(()=>({hash:location.hash, body:(document.body.innerText||'').replace(/\\n+/g,' | ').slice(0,300), buttons:[...document.querySelectorAll('button')].map(b=>b.innerText.trim()).filter(Boolean).slice(0,8)}))()`);
  await h.shot('try-page.png');
  console.log(JSON.stringify(out, null, 1));
} finally { await h.close(); }
