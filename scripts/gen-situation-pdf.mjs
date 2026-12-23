// One A4 PDF per ready-made situation, rendered at build time so the Arabic
// shapes correctly and the file works offline inside the app.
// Output: public/pdf-sit/<id>.pdf   Run before `next build`.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'pdf-sit');
const scenes = path.join(root, 'public', 'scenes');
const pdfImg = path.join(os.tmpdir(), 'pdfimg');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const CONCURRENCY = 4;
const AR_DIGITS = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
const esc = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/[\u0660-\u0669]/g,(d)=>String(AR_DIGITS.indexOf(d)));
const LTR_RUN = /[A-Za-z_][A-Za-z0-9_'\u2019\-\u2013.,:;!?"()\/&%+ ]*[A-Za-z0-9_.!?:;)"',]|[A-Za-z_]/g;
const mix = (s) => { const str=String(s); const re=new RegExp(LTR_RUN.source,'g'); let out='',last=0,m;
  while((m=re.exec(str))){ const run=m[0].replace(/ +$/,''); out+=esc(str.slice(last,m.index))+`<bdi dir="ltr">${esc(run)}</bdi>`; last=m.index+run.length; }
  return out+esc(str.slice(last)); };

const data = JSON.parse(fs.readFileSync(path.join(root,'src','lib','kalimni','situations.json'),'utf8'));
const credits = JSON.parse(fs.readFileSync(path.join(root,'src','lib','kalimni','scenes-credits.json'),'utf8')).scenes;

const page = (s) => {
  const c = credits[s.id] || {};
  const img = path.join(os.tmpdir(), 'pdfimg', s.id + '.jpg');
  const words = s.words.map((w)=>`<tr><td class="en" dir="ltr">${esc(w.en)}</td><td>${mix(w.ar)}</td><td class="said">${esc(w.said)}</td></tr>
    <tr><td class="ex" colspan="3" dir="ltr">${esc(w.ex)} <span class="exar">— ${mix(w.exAr)}</span></td></tr>`).join('');
  const sents = s.sentences.map((x)=>`<tr><td class="en" dir="ltr">${esc(x.en)}</td><td>${mix(x.ar)}</td></tr>`).join('');
  const dlg = s.dialogue.map((d)=>`<div class="line"><b>${mix(d.who)}</b><span class="en" dir="ltr">${esc(d.en)}</span><span class="ar">${mix(d.ar)}</span></div>`).join('');
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@page{size:A4;margin:13mm 13mm 14mm}
body{font-family:'Noto Sans Arabic','DejaVu Sans',Arial,sans-serif;color:#182033;margin:0;font-size:10.5pt;line-height:1.65}
.head{display:flex;align-items:baseline;justify-content:space-between;border-bottom:3px solid #6459E6;padding-bottom:6px;margin-bottom:10px}
.brand{font-weight:700;color:#4438C3;font-size:11pt}
h1{font-size:19pt;margin:0}
.lv{background:#6459E6;color:#fff;border-radius:20px;padding:2px 12px;font-size:9pt}
img{width:100%;height:52mm;object-fit:cover;border-radius:10px;margin:2mm 0 4mm}
h2{font-size:12pt;color:#4438C3;margin:6mm 0 2mm;border-right:4px solid #3EC5C0;padding-right:6px}
table{width:100%;border-collapse:collapse}
td{padding:1.4mm 2mm;border-bottom:1px solid #e7e2fb;vertical-align:top}
td.en{font-family:'DejaVu Sans',Arial,sans-serif;font-size:10pt;color:#20204a;width:46%}
td.said{font-size:9pt;color:#6b6790;width:22%}
td.ex{font-size:9pt;color:#4a4a6a;background:#faf9ff}
.exar{font-family:'Noto Sans Arabic',Arial,sans-serif}
.line{display:flex;gap:3mm;padding:1.6mm 0;border-bottom:1px solid #e7e2fb}
.line b{color:#4438C3;min-width:16mm}
.line .en{font-family:'DejaVu Sans',Arial,sans-serif;font-size:10pt;width:45%}
.line .ar{flex:1}
.tip{background:#f2f7ff;border:1px solid #cfe0ff;border-radius:8px;padding:3mm;margin-top:4mm}
.tip b{color:#4438C3}
.foot{position:fixed;bottom:0;left:0;right:0;font-size:7.5pt;color:#9a96b5;text-align:center}
</style></head><body>
<div class="head"><div><div class="brand">كَلِّمْني</div><h1>${mix(s.title)}</h1></div><span class="lv">${esc(s.level)}</span></div>
${fs.existsSync(img) ? `<img src="file://${img}">` : ''}
<h2>كلمات تحتاجها</h2><table>${words}</table>
<h2>جُمل تقولها</h2><table>${sents}</table>
<h2>حوار قصير</h2>${dlg}
<div class="tip"><b>نصيحة:</b> ${mix(s.tip)}</div>
<div class="foot">كَلِّمْني · صورة: ${esc(c.photographer||'')} / ${esc(c.source||'Pexels')}</div>
</body></html>`;
};

fs.mkdirSync(outDir, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'kal-sit-'));
const run = (args) => new Promise((res)=>execFile(CHROME,args,{timeout:60000},(e)=>res(e||null)));
const jobs = data.map((s)=>({ id:s.id, html:page(s) }));
let done=0, failed=[];
async function worker(){
  while(jobs.length){
    const j = jobs.shift();
    const hp = path.join(tmp, j.id+'.html');
    fs.writeFileSync(hp, j.html);
    const pp = path.join(outDir, j.id+'.pdf');
    const err = await run(['--headless=new','--disable-gpu','--no-sandbox','--no-pdf-header-footer','--virtual-time-budget=4000',`--print-to-pdf=${pp}`,'file://'+hp]);
    if (err || !fs.existsSync(pp) || fs.statSync(pp).size < 3000) failed.push(j.id); else done++;
  }
}
await Promise.all(Array.from({length:CONCURRENCY}, worker));
fs.rmSync(tmp,{recursive:true,force:true});
const sizes = fs.readdirSync(outDir).filter(f=>f.endsWith('.pdf')).map(f=>fs.statSync(path.join(outDir,f)).size);
console.log('pdfs', done, 'failed', failed.join(',')||'none', 'totalMB', (sizes.reduce((a,b)=>a+b,0)/1048576).toFixed(1));
