// Static accessibility and keyboard checks that fail loudly.
// Runs against the exported site: no positive tabindex, every icon control has
// a name, focus is visible, every dialog can be escaped, and no dialog traps
// the keyboard on a single element.
import { start } from './lib/harness.mjs';

const h = await start({ root: 'out' });
let failures = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`);
  if (!ok) failures += 1;
};

try {
  await h.open(h.url('/'));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify({ name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'Mohammed Mansour' }))}); 1`);
  await h.open(h.url('/'), 3200);

  const audit = await h.evaluate(`(()=>{
    const all=[...document.querySelectorAll('*')];
    const positive=all.filter(el=>{const t=el.getAttribute('tabindex');return t!==null&&Number(t)>0}).map(el=>el.tagName+'.'+String(el.className).slice(0,30));
    const unnamed=all.filter(el=>{
      if(!['BUTTON','A','INPUT'].includes(el.tagName))return false;
      if(el.offsetParent===null)return false;
      const name=(el.getAttribute('aria-label')||el.textContent||el.getAttribute('title')||'').trim();
      return name.length===0;
    }).map(el=>el.tagName+'.'+String(el.className).slice(0,30));
    const fakeButtons=all.filter(el=>el.getAttribute('role')==='button'&&!el.hasAttribute('tabindex')).length;
    const langOk=document.documentElement.getAttribute('lang')==='ar';
    return {positive,unnamed,fakeButtons,langOk};
  })()`);
  check('no positive tabindex', audit.positive.length === 0, audit.positive.slice(0, 4).join(', '));
  check('every visible control has an accessible name', audit.unnamed.length === 0, audit.unnamed.slice(0, 6).join(', '));
  check('every role="button" is focusable', audit.fakeButtons === 0, String(audit.fakeButtons));
  check('document language is Arabic', audit.langOk);

  // the skip link must be the first Tab stop and must become visible on focus
  await h.evaluate(`document.activeElement&&document.activeElement.blur();document.body.focus();1`);
  await h.press('Tab');
  await h.sleep(300);
  const skip = await h.evaluate(`(()=>{const el=document.activeElement;if(!el)return {ok:false};const r=el.getBoundingClientRect();return {ok:el.classList.contains('skip-link'),top:Math.round(r.top),text:(el.textContent||'').trim()}})()`);
  check('the skip link is the first Tab stop', skip.ok, skip.text);
  check('the skip link becomes visible when focused', skip.ok && skip.top >= 0, 'top=' + skip.top);

  // focus must be visible: a focused control gets an outline or a shadow
  await h.press('Tab');
  await h.press('Tab');
  const focusRing = await h.evaluate(`(()=>{const el=document.activeElement;if(!el||el===document.body)return {ok:false,why:'nothing focused'};const cs=getComputedStyle(el);const ring=(cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0)||cs.boxShadow!=='none';return {ok:ring,why:cs.outlineStyle+' '+cs.outlineWidth+' shadow:'+cs.boxShadow.slice(0,20),cls:String(el.className).slice(0,30)}})()`);
  check('keyboard focus is visible', focusRing.ok, focusRing.cls + ' ' + focusRing.why);

  // the name field must have a real label, not only a placeholder
  await h.evaluate(`localStorage.removeItem('kalimni');1`);
  await h.open(h.url('/'), 3200);
  const nameField = await h.evaluate(`(()=>{const el=document.querySelector('#gate-name');if(!el)return {present:false};const labels=el.labels?el.labels.length:0;const name=el.getAttribute('aria-label')||'';return {present:true,labels,aria:name}})()`);
  check('the name field is labelled', nameField.present && (nameField.labels > 0 || !!nameField.aria), JSON.stringify(nameField));
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify({ name: 'محمد', xp: 0, done: [], level: 'A0', learned: [], streak: 0, levelDone: [], certName: 'M' }))});1`);
  await h.open(h.url('/'), 3200);

  // the mascot art must fall back to something visible when the image fails
  const artFallback = await h.evaluate(`(()=>{const img=document.querySelector('img.hx-poster');if(!img)return {tested:false};img.dispatchEvent(new Event('error'));return {tested:true}})()`);
  if (artFallback.tested) {
    await h.sleep(400);
    const shown = await h.evaluate(`!!document.querySelector('.hx-poster-fallback,.hx-art-fallback')`);
    check('a failed mascot image falls back to a visible block', shown);
  }

  // a dialog must open with the keyboard, keep the keyboard inside it, close on Escape,
  // and expose more than one focusable control (a one-element trap blocks the content)
  const menuBtn = await h.tabTo((f) => f.cls.includes('menu-btn'), 20);
  check('the menu button is reachable with the keyboard', !!menuBtn);
  await h.press('Enter');
  await h.sleep(700);
  const nav = await h.tabTo((f) => f.cls.includes('nav-link') && f.text.includes('مسار التعلّم'), 30);
  check('menu links are reachable with the keyboard', !!nav);
  if (nav) {
    await h.press('Enter');
    await h.sleep(900);
    const row = await h.tabTo((f) => f.cls.includes('lesson-row') && !f.cls.includes('locked'), 120);
    check('lesson rows are reachable with the keyboard', !!row);
    if (row) {
      await h.press('Enter');
      for (let i = 0; i < 12 && !(await h.evaluate(`!!document.querySelector('.modal')`)); i += 1) await h.sleep(250);
      const opened = await h.evaluate(`!!document.querySelector('.modal')`);
      check('a lesson opens with Enter', opened);
      await h.sleep(400);
      if (opened) {
        const inside = await h.evaluate(`(()=>{const d=document.querySelector('.modal');return !!d&&d.contains(document.activeElement)})()`);
        check('focus moves into the dialog', inside);
        const stops = await h.evaluate(`(()=>{const d=document.querySelector('.modal');if(!d)return [];const nodes=[...d.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')];return nodes.filter(el=>el.offsetParent!==null).map(el=>el.tagName+'.'+String(el.className).slice(0,26))})()`);
        check('the dialog has more than one keyboard stop', stops.length > 1, stops.join(' | '));
        // Tab through the dialog: the focused control must change
        await h.evaluate(`(()=>{document.querySelectorAll('[data-tt]').forEach(el=>el.removeAttribute('data-tt'));[...document.querySelectorAll('button,[href],input,[tabindex]')].forEach((el,i)=>el.setAttribute('data-tt',String(i)));return 1})()`);
        const seen = [];
        for (let i = 0; i < Math.min(stops.length + 2, 12); i += 1) {
          seen.push(await h.evaluate(`(document.activeElement&&document.activeElement.getAttribute('data-tt'))||'none'`));
          await h.press('Tab');
        }
        const stuck = seen.filter((v, i) => i > 0 && v === seen[i - 1]).length;
        check('Tab keeps moving inside the dialog', stuck === 0, seen.join(' > '));
        await h.press('Escape');
        await h.sleep(500);
        check('Escape closes the dialog', !(await h.evaluate(`!!document.querySelector('.modal')`)));
      }
    }
  }
  await h.shot('a11y.png');
} catch (error) {
  console.error('FAIL a11y: ' + error.message);
  failures += 1;
} finally {
  await h.close();
}

console.log(failures === 0 ? 'PASS a11y: no keyboard or naming blockers found' : `FAIL a11y: ${failures} problem(s)`);
process.exit(failures === 0 ? 0 : 1);
