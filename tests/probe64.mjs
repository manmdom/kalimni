import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
try {
  const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
  await h.open('https://kalimni.pages.dev/?v='+Date.now(), 8000); await h.sleep(1200);
  await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))});1`);
  await h.open('https://kalimni.pages.dev/?v='+Date.now(), 8000); await h.sleep(5000);
  console.log(JSON.stringify(await h.evaluate(`(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.children.length<6&&/تحدي اللهجة/.test(e.innerText||'')&&e.getBoundingClientRect().height>40);if(!el)return 'none';let out=[],p=el;for(let i=0;i<4&&p;i++){const s=getComputedStyle(p);out.push({cls:p.className.toString().slice(0,80),op:s.opacity,bg:s.backgroundColor,color:s.color,anim:s.animationName+' '+s.animationDuration+' '+s.animationFillMode,trans:s.transition.slice(0,40),h:Math.round(p.getBoundingClientRect().height)});p=p.parentElement}return out})()`)));
} finally { await h.close(); }
