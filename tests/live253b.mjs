import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const out = {};
async function waitFor(expr, ms = 10000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await h.evaluate(expr)) return true; await h.sleep(300); } return false; }
async function clickText(t) { return await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>(x.innerText||'').trim().includes(${JSON.stringify(t)})); if(!b) return false; b.click(); return true;})()`); }
try {
  const seed = { name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M', account: { type: 'guest' }, introDone: true };
  await h.open('https://kalimni.pages.dev/', 4000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); 1`);
  // --- step 3 -> 4 card
  await h.open('https://kalimni.pages.dev/#/try', 7000);
  await h.sleep(2500);
  await clickText('يلا نقولها'); await h.sleep(1400);
  await clickText('تخطّى'); await h.sleep(1600);
  out.s3 = await h.evaluate(`document.querySelector('.kt-count')?.textContent||''`);
  for (const l of ['ورّيني','بطاقتي','شوف','كمّل','يلا']) { if (await clickText(l)) { await h.sleep(1600); break; } }
  out.s4 = await h.evaluate(`(()=>({step:document.querySelector('.kt-count')?.textContent||'', h1:document.querySelector('.kt-h1')?.textContent||'', canvas:!!document.querySelector('canvas'), img:!!document.querySelector('img[src^="data:image"]'), share:[...document.querySelectorAll('button')].some(b=>(b.innerText||'').includes('شارك')), dl:[...document.querySelectorAll('button')].some(b=>(b.innerText||'').includes('نزّل'))}))()`);
  await h.shot('live253-try-card.png');
  // --- account modal then signup screen
  await h.open('https://kalimni.pages.dev/', 7000); await h.sleep(2200);
  await h.evaluate(`(()=>{const b=document.querySelector('.profile-mini'); if(b) b.click(); return 1;})()`); await h.sleep(1600);
  out.signupClick = await clickText('سجّل حسابك'); await h.sleep(1800);
  out.signupChoose = await h.evaluate(`(()=>({text:(document.querySelector('.signup-card')?.innerText||'').replace(/\\n+/g,' | ').slice(0,260)}))()`);
  await h.shot('live253-signup.png');
  out.emailClick = await clickText('سجّل بالإيميل'); await h.sleep(1600);
  out.emailMode = await h.evaluate(`(()=>({text:(document.querySelector('.signup-card')?.innerText||'').replace(/\\n+/g,' | ').slice(0,300), hasSignin:[...document.querySelectorAll('button')].some(b=>(b.innerText||'').includes('سجّل دخول'))}))()`);
  await h.shot('live253-signin-mode.png');
  console.log(JSON.stringify(out, null, 1));
} finally { await h.close(); }
