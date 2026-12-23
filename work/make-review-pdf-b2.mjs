import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const all = JSON.parse(fs.readFileSync('src/lib/kalimni/situations.json', 'utf8'));
const data = all.filter((s) => s.level === 'B2');

const GRAMMAR = 'مضارع تام مستمر · مجهول · كلام منقول · شرط ثالث';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const esc2 = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ltrWrap = (t) => esc2(t).replace(/([A-Za-z][A-Za-z0-9'.,?!\-]*(?: [A-Za-z0-9'.,?!\-]+)*)/g, '<span class="ltr">$1</span>');

const page = (s, i) => `
<section class="page">
  <header>
    <div class="num">${i}</div>
    <div>
      <h1>${esc(s.title)}</h1>
      <p class="meta">المستوى ${s.level} · ${s.id}</p>
    </div>
  </header>

  <div class="label">القواعد في الموقف</div>
  <p class="tip">${GRAMMAR}</p>

  <div class="label">الكلمات الستة</div>
  <table>
    <thead><tr><th>الكلمة والمثال</th><th>المعنى</th><th>تنطق</th></tr></thead>
    <tbody>
      ${s.words.map((w) => `<tr><td><span class="en strong">${esc(w.en)}</span><br><span class="ex">${esc(w.ex)}</span><br><span class="exar">${esc(w.exAr)}</span></td><td>${esc(w.ar)}</td><td class="said">${esc(w.said)}</td></tr>`).join('')}
    </tbody>
  </table>

  <div class="label">الجمل الخمسة</div>
  <div class="sent">
    ${s.sentences.map((x, k) => `<p><span class="n">${k + 1}</span><span class="en">${esc(x.en)}</span><br><span class="ar">${esc(x.ar)}</span></p>`).join('')}
  </div>

  <div class="label">الحوار</div>
  <div class="dialogue">
    ${s.dialogue.map((d) => `<div class="line"><span class="who">${esc(d.who)}</span> <span class="en">${esc(d.en)}</span><br><span class="ar">${esc(d.ar)}</span></div>`).join('')}
  </div>

  <div class="label">نصيحة</div>
  <p class="tip">${ltrWrap(s.tip.replace(/[«»]/g, ""))}</p>
</section>`;

const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>مراجعة المواقف B2</title>
<style>
  @page { size: A4; margin: 12mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: "Noto Naskh Arabic", "Amiri", "DejaVu Sans", sans-serif; color: #111; background: #fff; margin: 0; }
  .cover { padding: 30mm 0 0; text-align: center; }
  .cover h1 { font-size: 30pt; margin: 0 0 10px; }
  .cover p { font-size: 13pt; line-height: 1.9; margin: 4px 0; }
  .page { page-break-before: always; zoom: 0.76; }
  .page:first-of-type { page-break-before: avoid; }
  header { display: flex; gap: 12px; align-items: baseline; border-bottom: 2px solid #111; padding-bottom: 8px; margin-bottom: 14px; }
  header .num { font-size: 15pt; font-weight: 700; }
  header h1 { font-size: 20pt; margin: 0; }
  header .meta { font-size: 10.5pt; color: #444; margin: 2px 0 0; }
  .label { font-size: 11pt; font-weight: 700; margin: 9px 0 4px; border-right: 4px solid #111; padding-right: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 9.5pt; }
  th, td { border: 1px solid #bbb; padding: 2px 5px; text-align: right; vertical-align: top; }
  th { background: #eee; font-size: 10.5pt; }
  .en { direction: ltr; unicode-bidi: isolate; font-family: "DejaVu Sans", Arial, sans-serif; font-size: 11.5pt; }
  td.en { font-weight: 700; }
  .tag { text-align: center; font-size: 10pt; }
  .said { font-size: 10.5pt; color: #333; }
  tr.ex td { font-size: 9pt; color: #333; border-top: 0; padding: 1px 5px 3px; }
  .examples .ar, .sent .ar, .dialogue .ar { font-size: 11pt; color: #333; }
  .sent p { margin: 0 0 3px; line-height: 1.45; font-size: 9.5pt; }
  .sent .n { display: inline-block; min-width: 16px; font-weight: 700; }
  .line { margin: 0 0 4px; padding-right: 8px; border-right: 2px solid #ddd; line-height: 1.5; }
  .line .who { font-size: 9pt; font-weight: 700; color: #555; }
  .strong { font-weight: 700; }
  .ltr { direction: ltr; unicode-bidi: isolate; }
  .ex { font-size: 8.5pt; color: #333; direction: ltr; unicode-bidi: isolate; display: inline-block; }
  .exar { font-size: 8.5pt; color: #444; }
  .line .en { font-size: 9.5pt; }
  .line .ar { font-size: 9pt; color: #333; }
  .tip { font-size: 9.5pt; line-height: 1.7; background: #f2f2f2; border: 1px solid #bbb; padding: 7px 9px; }
</style>
</head>
<body>
<section class="cover">
  <h1>مراجعة المواقف — B2</h1>
  <p>12 موقف جديد · كلهم مستوى B2</p>
  <p>القواعد: مضارع تام مستمر، المجهول المتقدم، الكلام المنقول، الشرط الثالث، although / however / unless.</p>
  <p>الترتيب داخل المستوى من الأسهل للأصعب حسب مقياس الصعوبة.</p>
  <p style="margin-top:26px;font-size:11pt;color:#555">نسخة للمراجعة فقط — ما تنشرش وما تدخلش التطبيق قبل الموافقة.</p>
</section>
${data.map((s, i) => page(s, i + 1)).join('\n')}
</body></html>`;

fs.writeFileSync('/tmp/review.html', html);
execFileSync('/usr/bin/google-chrome', [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--no-pdf-header-footer', '--print-to-pdf=/tmp/situations-B2-review.pdf', 'file:///tmp/review.html',
], { stdio: 'inherit' });
console.log('pages:', data.length);
