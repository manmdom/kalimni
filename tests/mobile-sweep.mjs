// Phone-width sweep (390×844, the size محمد uses): every screen opens, nothing scrolls
// sideways, the drawer works, and the conversation / video / achievements screens have
// their content. Runs against out/.
import { start, fail } from './lib/harness.mjs';

const h = await start({ root: 'out' });
const PROFILE = { name: 'محمد', xp: 0, done: [], level: 'C1', learned: [], streak: 0, levelDone: [], certName: 'Mohammed Mansour' };
const problems = [];
const rows = [];

const screen = async (label) => {
  await h.evaluate(`(()=>{const n=[...document.querySelectorAll('button,a')].find(x=>(x.textContent||'').trim()===${JSON.stringify(label)});if(!n)return false;n.click();return true})()`);
  await h.sleep(1200);
  return h.evaluate(`(()=>{const d=document.documentElement;
    return {w:window.innerWidth, sw:d.scrollWidth, len:(document.body.innerText||'').trim().length, errs:(window.__errs||[]).slice(-3)}})()`);
};

try {
  await h.open(h.url('/'));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(PROFILE))}); 1`);
  await h.open(h.url('/'), 3500);
  await h.evaluate(`(()=>{window.__errs=[];window.addEventListener('error',e=>window.__errs.push('error: '+e.message));
    const oe=console.error;console.error=(...a)=>{window.__errs.push('console.error: '+a.map(String).join(' ').slice(0,120));oe.apply(console,a)};return 1})()`);

  // the drawer: on a phone the nav lives behind the menu button
  const menu = await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/قائمة|menu/i.test((x.getAttribute('aria-label')||'')+x.className));if(!b)return false;b.click();return true})()`);
  await h.sleep(800);
  const navOpen = await h.evaluate(`(()=>{const n=[...document.querySelectorAll('button,a')].filter(x=>(x.textContent||'').trim()==='مسار التعلّم');return n.some(x=>x.offsetParent!==null)})()`);
  if (!menu) problems.push('drawer: the menu button was not found');
  if (!navOpen) problems.push('drawer: the nav links are not visible after opening the menu');
  await h.shot('mobile-drawer.png');
  await h.evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/قائمة|menu/i.test((x.getAttribute('aria-label')||'')+x.className));if(b)b.click();return 1})()`);
  await h.sleep(500);

  for (const label of ['الرئيسية', 'مسار التعلّم', 'المفردات', 'الأنماط', 'الاستماع', 'المحادثة', 'أدوات الذكاء', 'مكتبة الفيديو', 'تحديد المستوى', 'إنجازاتك']) {
    const r = await screen(label);
    rows.push({ label, ...r });
    if (!r) { problems.push(`${label}: did not open`); continue; }
    if (r.len < 120) problems.push(`${label}: looks empty (${r.len} chars)`);
    if (r.sw > r.w + 2) problems.push(`${label}: page scrolls sideways (${r.sw} > ${r.w})`);
    if (r.errs && r.errs.length) problems.push(`${label}: ${r.errs.join(' | ')}`);
  }

  // conversation practice: the dialogue grid renders and a scenario opens with lines
  await screen('المحادثة');
  const conv = await h.evaluate(`(()=>({cards:document.querySelectorAll('button.scenario').length}))()`);
  if (conv.cards < 100) problems.push('conversation: the dialogue grid is short (' + conv.cards + ' cards)');
  const opened = await h.evaluate(`(()=>{const c=document.querySelector('button.scenario');if(!c)return false;c.click();return true})()`);
  await h.sleep(1500);
  const convBody = await h.evaluate(`(()=>({len:(document.body.innerText||'').trim().length, hasPlay:/اسمع الحوار/.test(document.body.innerText||''), hasRole:/جرّب الدور/.test(document.body.innerText||'')}))()`);
  if (!opened) problems.push('conversation: a scenario did not open');
  else if (convBody.len < 300) problems.push('conversation: the opened dialogue looks empty');
  if (opened && !convBody.hasPlay) problems.push('conversation: the dialogue has no listen button');
  if (opened && !convBody.hasRole) problems.push('conversation: the dialogue has no role-play button');
  await h.shot('mobile-conversation.png');

  // the AI chat tab keeps its seven scenarios
  await screen('أدوات الذكاء');
  await h.evaluate(`(()=>{const t=[...document.querySelectorAll('button')].find(b=>(b.textContent||'').trim()==='محادثة');if(t)t.click();return 1})()`);
  await h.sleep(1000);
  const aiChat = await h.evaluate(`(()=>{const t=document.body.innerText||'';return ['في المطار','في المقهى','في التاكسي','في الفندق','في السوق','مقابلة عمل'].filter(n=>t.includes(n))})()`);
  if (aiChat.length < 6) problems.push('ai chat: missing scenarios (' + aiChat.length + '/6)');

  // videos
  await screen('مكتبة الفيديو');
  const videos = await h.evaluate(`(()=>({cards:document.querySelectorAll('.video-card,.vid-card,a[href*="youtu"]').length, txt:(document.body.innerText||'').slice(0,120)}))()`);
  if (!videos.cards) problems.push('videos: no video cards rendered');

  // achievements
  await screen('إنجازاتك');
  const ach = await h.evaluate(`(()=>({badges:document.querySelectorAll('.badge,.ach,.achievement').length, txt:(document.body.innerText||'').slice(0,160)}))()`);
  if (!ach.badges) problems.push('achievements: no badges rendered');

  // a download button on the path: the lesson PDF link must have a real href
  await screen('مسار التعلّم');
  const pdf = await h.evaluate(`(()=>{const a=[...document.querySelectorAll('a')].find(x=>/pdf/.test(x.getAttribute('href')||''));return a?{href:a.getAttribute('href'),download:!!a.hasAttribute('download')}:null})()`);
  if (!pdf) problems.push('path: no PDF link found');
  else if (!/\/pdf\//.test(pdf.href)) problems.push('path: PDF link looks wrong: ' + pdf.href);
} catch (e) {
  problems.push('harness: ' + e.message);
}

for (const r of rows) console.log(`${r.label}: ${r.len} chars · width ${r.sw}/${r.w}${r.errs && r.errs.length ? ' · ' + r.errs.length + ' error(s)' : ''}`);
if (problems.length) {
  console.log('\nMOBILE SWEEP FAILED:');
  for (const p of problems) console.log('  - ' + p);
  process.exit(1);
}
console.log('\nMOBILE SWEEP OK');
process.exit(0);
