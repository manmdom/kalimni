import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'public');

const FONTS = `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@600;700&family=Inter:wght@500;600;700&display=swap" rel="stylesheet">`;

const iconHtml = (size, purpose) => {
  const frac = purpose === 'maskable' ? 0.56 : 0.74;
  const radius = purpose === 'maskable' ? 0 : 0.2237; // iOS/Android squircle-ish rounding for "any"
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${FONTS}
<style>
html,body{margin:0;padding:0;background:transparent}
.tile{width:${size}px;height:${size}px;border-radius:${radius ? radius * 100 + '%' : '0'};background:linear-gradient(145deg,#6459e6,#4438c3);
display:flex;align-items:center;justify-content:center;overflow:hidden}
.word{font-family:'IBM Plex Sans Arabic',Arial,sans-serif;font-weight:700;color:#fff;line-height:1.15;letter-spacing:-1px;
padding-bottom:${size * 0.03}px;white-space:nowrap}
</style></head><body>
<div class="tile"><div class="word" id="w">كَلِّمْني</div></div>
<script>
(async function(){
  await document.fonts.ready;
  var el=document.getElementById('w');
  var max=(${size}*${frac});
  var s=${Math.round(size * 0.3)};
  el.style.fontSize=s+'px';
  while(el.getBoundingClientRect().width>max && s>8){ s-=1; el.style.fontSize=s+'px'; }
  window.__fitted={size:s,width:Math.round(el.getBoundingClientRect().width),font:getComputedStyle(el).fontFamily};
})();
</script></body></html>`;
};

const splashHtml = (w, h) => {
  const fs = w * 0.125;
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${FONTS}
<style>
html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}
.stage{width:${w}px;height:${h}px;background:linear-gradient(160deg,#4539c7 0%,#5b4ee0 55%,#766df0 100%);
display:flex;align-items:center;justify-content:center;color:#fff}
.inner{text-align:center;width:100%;padding:0 ${w * 0.056}px;box-sizing:border-box}
.word{font-family:'IBM Plex Sans Arabic',Arial,sans-serif;font-weight:700;font-size:${fs}px;letter-spacing:${-w * 0.0025}px;line-height:1.25}
.tag{margin-top:${w * 0.023}px;font:600 ${w * 0.0256}px Inter,Arial,sans-serif;letter-spacing:${w * 0.0087}px;color:#ffffffb8}
.bar{width:${w * 0.246}px;height:${Math.max(3, w * 0.0077)}px;border-radius:99px;background:#ffffff33;margin:${w * 0.066}px auto 0;overflow:hidden}
.bar i{display:block;width:42%;height:100%;border-radius:99px;background:#fff}
</style></head><body>
<div class="stage"><div class="inner">
<div class="word">كَلِّمْني</div>
<div class="tag">ENGLISH, YOUR WAY</div>
<div class="bar"><i></i></div>
</div></div>
<script>document.fonts.ready.then(function(){window.__ready=true});</script>
</body></html>`;
};

const homeHtml = (iconData) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${FONTS}
<style>
html,body{margin:0;width:390px;height:844px;overflow:hidden}
.screen{position:relative;width:390px;height:844px;background:
radial-gradient(120% 80% at 20% 0%, #2b2f52 0%, #171a2e 45%, #0d0f1c 100%);color:#fff;
font-family:'IBM Plex Sans Arabic',Arial,sans-serif}
.status{direction:ltr;display:flex;justify-content:space-between;align-items:center;padding:14px 22px 0;font:600 14px Inter,Arial,sans-serif}
.sig{display:flex;align-items:center;gap:6px}
.dot{width:6px;height:6px;border-radius:50%;background:#fff}
.bars{display:flex;align-items:flex-end;gap:2px}
.bars i{display:block;width:3px;background:#fff;border-radius:1px}
.batt{width:22px;height:11px;border:1.5px solid #ffffffcc;border-radius:3px;position:relative}
.batt:after{content:'';position:absolute;inset:1.5px;right:6px;background:#fff;border-radius:1px}
.clock{margin-top:52px;text-align:center}
.clock b{display:block;font:200 74px Inter,Arial,sans-serif;letter-spacing:-2px}
.clock span{display:block;font-size:13px;color:#ffffffb0;margin-top:-6px}
.grid{position:absolute;top:270px;inset-inline:0;display:grid;grid-template-columns:repeat(4,1fr);gap:26px 8px;padding:0 18px}
.app{display:grid;justify-items:center;gap:8px}
.app img{width:60px;height:60px;border-radius:15px;box-shadow:0 6px 18px #0006}
.app span{font-size:11.5px;color:#f2f3fb;text-shadow:0 1px 3px #0008}
.dock{position:absolute;bottom:26px;inset-inline:16px;height:82px;border-radius:26px;background:#ffffff14;backdrop-filter:blur(8px)}
</style></head><body>
<div class="screen">
  <div class="status"><span>9:41</span><span class="sig"><span class="bars"><i style="height:4px"></i><i style="height:6px"></i><i style="height:8px"></i><i style="height:10px"></i></span><span style="font-size:11px">5G</span><span class="batt"></span></span></div>
  <div class="clock"><b>9:41</b><span>الأحد، ٢٠ ديسمبر</span></div>
  <div class="grid">
    <div class="app"><img src="${iconData}" alt=""><span>كَلِّمْني</span></div>
  </div>
  <div class="dock"></div>
</div>
<script>document.fonts.ready.then(function(){window.__ready=true});</script>
</body></html>`;

const run = async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--font-render-hinting=none', '--disable-lcd-text'],
  });
  const shoot = async (html, w, h, out, scale = 1) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    const page = await ctx.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    await page.screenshot({ path: out, omitBackground: false });
    const info = await page.evaluate(() => window.__fitted || null);
    await ctx.close();
    return info;
  };

  const jobs = [
    ['icon-512.png', 512, 512, 'any'],
    ['icon-192.png', 192, 192, 'any'],
    ['icon-maskable-512.png', 512, 512, 'maskable'],
    ['icon-maskable-192.png', 192, 192, 'maskable'],
    ['apple-touch-icon-180.png', 180, 180, 'any'],
    ['favicon-32.png', 32, 32, 'any'],
  ];
  for (const [file, size, , purpose] of jobs) {
    const info = await shoot(iconHtml(size, purpose), size, size, path.join(OUT, 'icons', file));
    console.log(file, JSON.stringify(info));
  }

  for (const [w, h] of [[1170, 2532], [1284, 2778], [1125, 2436]]) {
    await shoot(splashHtml(w, h), w, h, path.join(OUT, 'splash', `splash-${w}x${h}.png`));
    console.log('splash', w, h);
  }

  const iconB64 = (await import('node:fs')).readFileSync(path.join(OUT, 'icons', 'icon-192.png')).toString('base64');
  await shoot(homeHtml('data:image/png;base64,' + iconB64), 390, 844, path.join(OUT, 'preview-home.png'), 2);
  console.log('home mock');

  await browser.close();
};
run().catch(e => { console.error(e); process.exit(1); });
