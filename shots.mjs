import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const PORT = process.env.PORT || '3111';
const OUT = process.env.OUT || '/downloads/ai-tools';
const MODE = process.env.MODE || 'demo';
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--hide-scrollbars'],
});

const page = await browser.newPage();
await page.setViewport({ width: 430, height: 932, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
page.on('console', (m) => {
  const t = m.text();
  if (/error|Error|warn/i.test(t)) console.log('[page]', t.slice(0, 200));
});
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));

await page.evaluateOnNewDocument(() => {
  try {
    if (!localStorage.getItem('kalimni')) {
      localStorage.setItem('kalimni', JSON.stringify({ name: 'محمد', xp: 120, streak: 3, done: [], level: 'A2' }));
    }
  } catch {}
});

const shot = async (name) => {
  await sleep(350);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log('shot', name);
};

const clickText = async (text) => {
  const ok = await page.evaluate((t) => {
    const nodes = [...document.querySelectorAll('button, .chip, .ai-tab')];
    const el = nodes.find((n) => (n.textContent || '').trim().includes(t));
    if (el) {
      el.click();
      return true;
    }
    return false;
  }, text);
  if (!ok) throw new Error('not found: ' + text);
};

await page.goto(`http://127.0.0.1:${PORT}/kalimni/#/tools`, { waitUntil: 'networkidle2', timeout: 45000 });
await page.waitForFunction(() => document.body.innerText.includes('أدوات الذكاء'), { timeout: 30000 });
await sleep(900);

if (MODE === 'demo') {
  await shot('01-tools');

  // Tiny Lesson
  await page.click('#ai-situation');
  await page.type('#ai-situation', 'وصلت مطار اسطنبول وما لقيتش الشنطة، نحب نحكي مع الموظف', { delay: 8 });
  await clickText('ولّد الدرس');
  await page.waitForSelector('.ai-result-title', { timeout: 20000 });
  await sleep(400);
  await shot('02-lesson-top');

  await page.evaluate(() => {
    const el = [...document.querySelectorAll('.ai-section')].find((n) => (n.textContent || '').includes('حوار'));
    if (el) el.scrollIntoView({ block: 'center' });
  });
  await shot('03-lesson-dialogue');

  // Word Cam
  await clickText('كاميرا');
  await sleep(300);
  const file = await page.$('input[type=file]');
  await file.uploadFile('/tmp/cup.jpg');
  await page.waitForSelector('.ai-shot img', { timeout: 15000 });
  await clickText('شنو هذا بالإنجليزي؟');
  await page.waitForSelector('.ai-cam-word', { timeout: 20000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(300);
  await shot('04-camera');

  // Slang Hang
  await page.evaluate(() => {
    const tabs = [...document.querySelectorAll('.ai-tab')];
    const el = tabs.find((t) => (t.textContent || '').includes('محادثة'));
    if (el) el.click();
  });
  await sleep(400);
  await page.evaluate(() => {
    const chips = [...document.querySelectorAll('.ai-chips .chip')];
    const el = chips.find((c) => (c.textContent || '').includes('المقهى'));
    if (el) el.click();
  });
  await page.waitForSelector('.ai-msg.them:not(.ai-typing)', { timeout: 20000 });
  await sleep(700);
  await page.click('.ai-compose input');
  await page.type('.ai-compose input', 'Can I get a flat white please', { delay: 10 });
  await page.keyboard.press('Enter');
  try {
    await page.waitForFunction(
      () => document.querySelectorAll('.ai-msg.them:not(.ai-typing)').length >= 2,
      { timeout: 20000 }
    );
  } catch {
    console.log('second turn missing:', await page.evaluate(() => document.querySelectorAll('.ai-msg').length));
  }
  await page.evaluate(() => {
    const p = document.querySelector('.ai-phrase');
    if (p) p.click();
  });
  await page.waitForFunction(() => !document.querySelector('.ai-typing'), { timeout: 20000 });
  await sleep(500);
  await shot('05-hang');

  // desktop: where the tool sits in the sidebar
  const wide = await browser.newPage();
  await wide.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await wide.evaluateOnNewDocument(() => {
    try {
      localStorage.setItem('kalimni', JSON.stringify({ name: 'محمد', xp: 120, streak: 3, done: [], level: 'A2' }));
    } catch {}
  });
  await wide.goto(`http://127.0.0.1:${PORT}/kalimni/#/tools`, { waitUntil: 'networkidle2', timeout: 45000 });
  await wide.waitForFunction(() => document.body.innerText.includes('أدوات الذكاء'), { timeout: 30000 });
  await sleep(900);
  await wide.screenshot({ path: `${OUT}/00-sidebar.png` });
  console.log('shot 00-sidebar');
  await wide.close();
} else {
  await shot('06-key-setup');
  await clickText('كاميرا');
  await sleep(300);
  await shot('07-no-key');
}

await browser.close();
console.log('done');
