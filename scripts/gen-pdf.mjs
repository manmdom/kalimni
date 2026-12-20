// Renders one bilingual A4 PDF per lesson into public/pdf/<level>-<nn>.pdf.
// Run before `next build` so the files land in out/pdf/. Needs google-chrome.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(root, 'content', 'levels');
const outDir = path.join(root, 'public', 'pdf');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kalimni-pdf-'));
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const CONCURRENCY = 4;

const ORDER = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];
const files = fs.readdirSync(contentDir).filter((f) => /^[a-z]\d\.json$/.test(f));
const levels = files
  .map((f) => JSON.parse(fs.readFileSync(path.join(contentDir, f), 'utf8')))
  .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

const AR_DIGITS = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/[\u0660-\u0669]/g, (d) => String(AR_DIGITS.indexOf(d)));

// Mixed Arabic/English text: isolate every Latin run (with its attached
// punctuation and inner spaces) in an LTR bdi so bidi cannot reorder the
// words, dots or brackets around it.
const LTR_RUN = /[A-Za-z_][A-Za-z0-9_'\u2019\-\u2013.,:;!?"()\/&%+ ]*[A-Za-z0-9_.!?:;)"',]|[A-Za-z_]/g;
const mix = (s) => {
  const str = String(s);
  const re = new RegExp(LTR_RUN.source, 'g');
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(str))) {
    const run = m[0].replace(/ +$/, '');
    out += esc(str.slice(last, m.index)) + `<bdi dir="ltr">${esc(run)}</bdi>`;
    last = m.index + run.length;
  }
  return out + esc(str.slice(last));
};

const page = (lv, lesson, index) => {
  const steps = lesson.steps
    .map(
      (s, si) => `<section class="step">
      <h3><span class="num">${si + 1}</span> ${mix(s.title)}</h3>
      <table class="ex">
        ${s.examples.map((e) => `<tr><td class="en" dir="ltr">${esc(e.en)}</td><td class="ar">${mix(e.ar)}</td></tr>`).join('')}
      </table>
      <p class="note">${mix(s.note)}</p>
    </section>`
    )
    .join('');
  const words = lesson.words
    .map((w) => `<tr><td class="en" dir="ltr">${esc(w.en)}</td><td>${mix(String(w.ar).replace(/\s*\/\s*/g, '\u00a0/\u00a0'))}</td><td class="en" dir="ltr">${esc(w.example)}</td></tr>`)
    .join('');
  const patterns = (lesson.patterns || [])
    .map((p) => `<li><b dir="ltr">${esc(p.en)}</b><span>${mix(p.ar)}</span><em>${mix(p.use)}</em></li>`)
    .join('');
  const homework = [
    ...lesson.steps.map((s) => {
      const opts = (s.quiz.opts || [])
        .map((o, oi) => `<div class="opt"><bdi dir="ltr">${'ABCDEFGH'[oi] || oi + 1})</bdi> ${mix(o)}</div>`)
        .join('');
      return `<li>${mix(s.quiz.q)}${opts ? `<div class="opts">${opts}</div>` : ''}<div class="lines"></div></li>`;
    }),
    ...lesson.steps.map((s) => `<li>اكتب جملة من عندك تستخدم فيها: <span dir="ltr">${esc(s.examples[0].en.split(' ').slice(0, 2).join(' '))}…</span><div class="lines"></div></li>`),
  ]
    .map((li, i) => li.replace('<li>', `<li><b>${i + 1}.</b> `))
    .join('');
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<style>
@page { size: A4; margin: 14mm 14mm 16mm; }
*{box-sizing:border-box}
body{font-family:'Noto Sans Arabic','DejaVu Sans',Arial,sans-serif;color:#182033;margin:0;font-size:10.5pt;line-height:1.7}
.head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #5145d8;padding-bottom:8px;margin-bottom:14px}
.brand{font-weight:700;font-size:16pt;color:#5145d8}
.brand small{display:block;font:8pt 'DejaVu Sans';letter-spacing:1.2px;color:#9aa2b3}
.meta{text-align:left;font-size:9pt;color:#7e889d}
h1{font-size:17pt;margin:2px 0 4px}
.goal{background:#f5f4ff;border:1px solid #e6e3ff;border-radius:8px;padding:8px 10px;font-size:10pt;margin:0 0 12px}
h2{font-size:12pt;margin:16px 0 6px;color:#5145d8}
h3{font-size:11pt;margin:10px 0 4px}
.num{display:inline-block;width:16px;height:16px;border-radius:50%;background:#5145d8;color:#fff;font:8pt 'DejaVu Sans';text-align:center;line-height:16px}
table{width:100%;border-collapse:collapse;margin:4px 0}
.ex td{padding:3px 6px;border-bottom:1px dashed #e9ebf2;vertical-align:top}
td.en{font-family:'DejaVu Sans',Arial,sans-serif;font-size:10pt;color:#242b41;width:52%}
td.ar{color:#59637a}
.note{font-size:9.5pt;color:#707b91;background:#fafaff;border-right:3px solid #d8d4ff;padding:5px 8px;margin:5px 0}
.words th{background:#f5f4ff;font-size:9pt;text-align:right;padding:4px 6px;border-bottom:1px solid #e6e3ff}
.words td{font-size:9pt;padding:3px 6px;border-bottom:1px solid #f0f0f6;vertical-align:top}
.words td:nth-child(2){font-size:8.5pt;line-height:1.45;word-break:keep-all}
ul.pat{list-style:none;padding:0;margin:0}
ul.pat li{border:1px solid #e9ebf2;border-radius:8px;padding:6px 9px;margin-bottom:5px;font-size:9.5pt}
ul.pat li b{display:block;color:#242b41;font-size:10.5pt}
ul.pat li span{display:block;color:#59637a}
ul.pat li em{display:block;color:#8a94a6;font-style:normal;font-size:9pt}
ol.hw{padding-right:0;margin:4px 0;list-style:none}
ol.hw li{margin-bottom:6px;font-size:10pt}
ol.hw li b{color:#5145d8;margin-left:4px}
.lines{height:26px;border-bottom:1px solid #e2e4ec;margin-top:2px}
.opts{margin-top:3px}
.opts .opt{font-size:9.5pt;color:#3a4257;line-height:1.6;padding-right:6px}
.foot{margin-top:14px;border-top:1px solid #e9ebf2;padding-top:6px;font-size:8pt;color:#9aa2b3;display:flex;justify-content:space-between}
.tag{display:inline-block;background:#f1efff;color:#5548d5;border-radius:20px;padding:1px 8px;font-size:8pt}
</style></head><body>
<div class="head"><div class="brand">كَلِّمْني<small>ENGLISH, YOUR WAY</small></div><div class="meta"><span class="tag">${esc(lv.id)} · ${esc(lv.name)}</span><div>درس ${index} من ${lv.lessons.length}</div><div>${esc(lesson.minutes)} ${lesson.minutes >= 3 && lesson.minutes <= 10 ? 'دقائق' : 'دقيقة'}</div></div></div>
<h1>${esc(lesson.title)}</h1>
<p class="goal"><b>هدف الدرس:</b> ${esc(lesson.goal)}</p>
${steps}
<h2>كلمات الدرس</h2>
<table class="words"><colgroup><col style="width:24%"><col style="width:28%"><col style="width:48%"></colgroup><tr><th>English</th><th>المعنى</th><th>مثال</th></tr>${words}</table>
${patterns ? `<h2>أنماط الكلام</h2><ul class="pat">${patterns}</ul>` : ''}
<h2>الواجب</h2>
<ol class="hw">${homework}</ol>
<div class="foot"><span>منصة كَلِّمْني · ليست جهة أكاديمية معتمدة</span><span dir="ltr">kalimni · ${esc(lv.id)}-${String(index).padStart(2, '0')}</span></div>
</body></html>`;
};

const run = (args) => new Promise((resolve) => execFile(CHROME, args, { timeout: 60000 }, (err) => resolve(err || null)));

const ONLY = (process.env.ONLY || '').split(',').map((x) => x.trim()).filter(Boolean);
const jobs = [];
levels.forEach((lv) => {
  lv.lessons.forEach((lesson, i) => {
    const id = `${lv.id.toLowerCase()}-${String(i + 1).padStart(2, '0')}`;
    if (ONLY.length && !ONLY.includes(id)) return;
    jobs.push({ id, html: page(lv, lesson, i + 1) });
  });
});

fs.mkdirSync(outDir, { recursive: true });
const manifestPath = path.join(outDir, '.manifest.json');
let manifest = {};
try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch { manifest = {}; }
const hashOf = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
const nextManifest = { ...manifest };
let skipped = 0;
const pending = [];
for (const job of jobs) {
  const h = hashOf(job.html);
  nextManifest[job.id] = h;
  const pdf = path.join(outDir, job.id + '.pdf');
  if (manifest[job.id] === h && fs.existsSync(pdf) && fs.statSync(pdf).size > 2000) { skipped++; continue; }
  pending.push(job);
}
jobs.length = 0;
jobs.push(...pending);
console.log(`PDFs: ${skipped} unchanged, ${jobs.length} to render`);
let done = 0;
const failed = [];
async function worker() {
  while (jobs.length) {
    const job = jobs.shift();
    const htmlPath = path.join(tmpDir, job.id + '.html');
    fs.writeFileSync(htmlPath, job.html);
    const pdfPath = path.join(outDir, job.id + '.pdf');
    const err = await run([
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      '--virtual-time-budget=4000',
      `--print-to-pdf=${pdfPath}`,
      'file://' + htmlPath,
    ]);
    if (err || !fs.existsSync(pdfPath) || fs.statSync(pdfPath).size < 2000) failed.push(job.id);
    else {
      done++;
      nextManifest[job.id] = hashOf(job.html);
      fs.writeFileSync(manifestPath, JSON.stringify(nextManifest));
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
fs.rmSync(tmpDir, { recursive: true, force: true });
fs.writeFileSync(manifestPath, JSON.stringify(nextManifest));
console.log(`PDFs: ${done} written, ${skipped} unchanged, ${failed.length} failed${failed.length ? ' (' + failed.slice(0, 5).join(', ') + ')' : ''}`);
if (failed.length) process.exit(1);
