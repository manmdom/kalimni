import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const files = ['sit-A0.json', 'sit-A1a.json', 'sit-A1b.json', 'sit-A1c.json'];
const data = files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')));

const TAGS = {
  coffee:'A1', tea:'A1', water:'A1', cup:'A1', sugar:'A2', bill:'A2',
  bread:'A1', cake:'A1', bag:'A1', hot:'A1', fresh:'A2', 'how much':'A1',
  hair:'A1', short:'A1', beard:'A2', cut:'A1', wait:'A1', clean:'A1',
  menu:'A1', order:'A2', waiter:'A1', chicken:'A1', spicy:'A2',
  price:'A1', cheap:'A1', expensive:'A2', size:'A2', kilo:'A2', money:'A1',
  basket:'A2', milk:'A1', cashier:'A2', total:'A2', card:'A1',
  birthday:'A1', present:'A1', candle:'A2', friend:'A1', happy:'A1',
  book:'A1', page:'A1', homework:'A1', question:'A1', word:'A1', repeat:'A2',
  name:'A1', from:'A1', work:'A1', nice:'A1', city:'A1', family:'A1',
  floor:'A1', lift:'A1', shop:'A1', sale:'A2', exit:'A1', parking:'A2',
  wedding:'A2', gift:'A2', congratulations:'A2', food:'A1', guest:'A2', welcome:'A1',
  dictionary:'A2', author:'A2', shelf:'A2', copy:'A2', English:'A1',
};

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

  <div class="label">الكلمات الستة</div>
  <table>
    <thead><tr><th>الكلمة والمثال</th><th>Oxford</th><th>المعنى</th><th>تنطق</th></tr></thead>
    <tbody>
      ${s.words.map((w) => `<tr><td><span class="en strong">${esc(w.en)}</span><br><span class="ex">${esc(w.ex)}</span><br><span class="exar">${esc(w.exAr)}</span></td><td class="tag">${TAGS[w.en] || 'A1'}</td><td>${esc(w.ar)}</td><td class="said">${esc(w.said)}</td></tr>`).join('')}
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
<title>مراجعة المواقف A0 وA1</title>
<style>
  @page { size: A4; margin: 12mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: "Noto Naskh Arabic", "Amiri", "DejaVu Sans", sans-serif; color: #111; background: #fff; margin: 0; }
  .cover { padding: 30mm 0 0; text-align: center; }
  .cover h1 { font-size: 30pt; margin: 0 0 10px; }
  .cover p { font-size: 13pt; line-height: 1.9; margin: 4px 0; }
  .page { page-break-before: always; zoom: 0.86; }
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
  <h1>مراجعة المواقف — A0 و A1</h1>
  <p>12 موقف مكتوبين من جديد · 3 في A0 و9 في A1</p>
  <p>القاعدة: حاضر بسيط، أمر، can، فيه/هناك، وأسئلة الحاضر. بلا ماضي وبلا مضارع تام وبلا شرط.</p>
  <p>وسم Oxford لكل كلمة مكتوب في الجدول.</p>
  <p style="margin-top:26px;font-size:11pt;color:#555">نسخة للمراجعة فقط — ما تنشرش وما تدخلش التطبيق قبل الموافقة.</p>
</section>
${data.map((s, i) => page(s, i + 1)).join('\n')}
</body></html>`;

fs.writeFileSync('/tmp/review.html', html);
execFileSync('/usr/bin/google-chrome', [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--no-pdf-header-footer', '--print-to-pdf=/tmp/situations-A0-A1-review.pdf', 'file:///tmp/review.html',
], { stdio: 'inherit' });
console.log('pages:', data.length);
