import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const out = {};
async function waitFor(expr, ms = 10000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await h.evaluate(expr)) return true; await h.sleep(300); } return false; }
async function clickText(t) { return await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>(x.innerText||'').trim().includes(${JSON.stringify(t)})); if(!b) return false; b.click(); return true;})()`); }
try {
  const seed = { name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M', account: { type: 'guest' }, introDone: true };
  await h.open('https://kalimni.pages.dev/', 4000);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))}); localStorage.setItem('kalimni:v1:jomal-intro', JSON.stringify(['A0'])); 1`);
  await h.open('https://kalimni.pages.dev/', 7000);
  await h.sleep(2500);
  out.home = await h.evaluate(`(()=>({h1:document.querySelector('h1')?.textContent||'', tryCard:(document.querySelector('.k-try')?.innerText||'').replace(/\\n+/g,' | ').slice(0,120)}))()`);
  await h.shot('live253-home.png');

  // 60s flow to the card
  await h.evaluate(`(()=>{const b=document.querySelector('.k-try'); if(b) b.click(); return 1;})()`);
  out.tryOpen = await waitFor(`location.hash==='#/try' && !!document.querySelector('.kt-count')`, 9000);
  await h.sleep(1200);
  out.tryStep1 = await h.evaluate(`document.querySelector('.kt-count')?.textContent||''`);
  await h.shot('live253-try1.png');
  await clickText('يلا نقولها'); await h.sleep(1500);
  out.tryStep2 = await h.evaluate(`document.querySelector('.kt-count')?.textContent||''`);
  await clickText('تخطّى — ورى النتيجة'); await h.sleep(1600);
  out.tryStep3 = await h.evaluate(`document.querySelector('.kt-count')?.textContent||''`);
  for (const label of ['ورّيني بطاقتي','شوف بطاقتك','كمّل','البطاقة','يلا']) { if (await clickText(label)) { await h.sleep(1600); break; } }
  out.card = await h.evaluate(`(()=>({step:document.querySelector('.kt-count')?.textContent||'', h1:(document.querySelector('.kt-h1')?.textContent||document.querySelector('h1')?.textContent||''), hasCanvas:!!document.querySelector('canvas'), share:(document.querySelector('.kt-card')?.innerText||document.body.innerText||'').includes('شارك')}))()`);
  await h.shot('live253-try-card.png');

  // account modal
  await h.open('https://kalimni.pages.dev/', 7000);
  await h.sleep(2200);
  await h.evaluate(`(()=>{const b=document.querySelector('.profile-mini'); if(b) b.click(); return 1;})()`);
  await h.sleep(1800);
  out.account = await h.evaluate(`(()=>{const t=(document.querySelector('.modal')?.innerText||'');return {open:!!document.querySelector('.modal'), noServerLine:t.includes('مافيش حساب ولا سيرفر'), syncLine:t.includes('مزامنة'), snippet:t.replace(/\\n+/g,' | ').slice(-260)}})()`);
  await h.shot('live253-account.png');
  // open signup
  for (const label of ['سجّل بالإيميل','سجّل حسابك','تسجيل','حساب']) { if (await clickText(label)) { await h.sleep(1500); break; } }
  out.signup = await h.evaluate(`(()=>({text:(document.body.innerText||'').replace(/\\n+/g,' | ').slice(0,300), hasSignin:[...document.querySelectorAll('button')].some(b=>(b.innerText||'').includes('سجّل دخول')), hasGuestOut:[...document.querySelectorAll('button')].some(b=>(b.innerText||'').includes('كمّل كضيف توا'))}))()`);
  await h.shot('live253-signup.png');

  // A0 lesson skip button
  await h.open('https://kalimni.pages.dev/#/jomal', 7000);
  await waitFor(`document.querySelectorAll('.jm-card').length===30`);
  await h.evaluate(`(()=>{const c=[...document.querySelectorAll('.jm-card')].find(x=>x.innerText.includes('تحيّة')); c&&c.click(); return 1;})()`);
  await h.sleep(1500);
  for (let i = 0; i < 3; i++) { await waitFor(`!!document.querySelector('.jm-actions .primary-btn')`, 5000); await h.evaluate(`(()=>{const b=document.querySelector('.jm-actions .primary-btn'); if(b) b.click(); return 1;})()`); await h.sleep(1300); }
  out.lesson = await h.evaluate(`(()=>({step:document.querySelector('.jm-step')?.textContent||'', skip:(document.querySelector('.skip-btn')?.textContent||'').trim()}))()`);
  await h.shot('live253-lesson.png');
  console.log(JSON.stringify(out, null, 1));
} finally { await h.close(); }
