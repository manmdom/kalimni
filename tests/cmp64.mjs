import { start } from './lib/harness.mjs';
const h = await start({ root: 'out', outDir: 'tests/artifacts' });
const seed = { name:'محمد', xp:0, done:[], level:'A0', learned:[], streak:0, levelDone:[], certName:'M', introDone:true, account:{type:'guest'} };
const probe = `(()=>{const el=document.querySelector('.k-try.k-tongue');if(!el)return 'no-card';const s=getComputedStyle(el);const r=el.getBoundingClientRect();const bs=[...el.querySelectorAll('*')].slice(0,4).map(c=>{const cs=getComputedStyle(c);return {cls:c.className.toString().slice(0,40),op:cs.opacity,color:cs.color,bg:cs.backgroundColor}});return {op:s.opacity,bg:s.backgroundColor,bgi:s.backgroundImage.slice(0,40),color:s.color,display:s.display,pos:s.position,h:Math.round(r.height),w:Math.round(r.width),cls:el.className,bs}})()`;
try {
  for (const [name,url] of [['NEW','https://kalimni.pages.dev/'],['OLD63','https://0933e7d4.kalimni.pages.dev/']]) {
    await h.open(url+'?v='+Date.now(), 8000); await h.sleep(1200);
    await h.evaluate(`localStorage.setItem('kalimni', ${JSON.stringify(JSON.stringify(seed))});1`);
    await h.open(url+'?v='+Date.now(), 8000); await h.sleep(4500);
    console.log(name, await h.evaluate(`!!document.querySelector('.app')`), JSON.stringify(await h.evaluate(probe)));
    console.log('SHOT', await h.shot('cmp-'+name+'.png'));
  }
} finally { await h.close(); }
