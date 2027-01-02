'use client';
// بطاقة المشاركة: صورة 1080×1920 (ستوري) ترسم على canvas — الجملة، الترجمة، القالب،
// الغزال، والـQR. كل شي يصير في المتصفح: ماكو خدمة تصوير ولا شبكة وقت التوليد.
// مكتبة الـQR (qrcode-generator، MIT) تتضمّن في الحزمة، فالـQR يخدم أوفلاين.
import qrcode from 'qrcode-generator';
import {BASE} from '../../app/base';

export const CARD_W = 1080;
export const CARD_H = 1920;
export const CARD_FILE = 'kalimni-60s.png';
// الرابط اللي يفتحه الـQR: نفس اللي في الهيدر والميتا، ما نبنيه من location باش
// الصورة تبقى صحيحة حتى كي تتولّد من التطبيق (WebView على localhost).
const SITE = 'https://kalimni.pages.dev/';

const AR = '"IBM Plex Sans Arabic", "Segoe UI", Arial, sans-serif';
const EN = 'Inter, "IBM Plex Sans Arabic", Arial, sans-serif';

export type CardData = {en: string; ar: string; frame: string; said: boolean};

function rrect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (!cur || g.measureText(next).width <= maxW) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ينزّل حجم الخط لحد ما الجملة تدخل في عدد السطور المسموح — باش ما يطلعش نص برّه الإطار
function fit(
  g: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  maxW: number,
  maxLines: number,
  start: number,
  min: number
): {size: number; lines: string[]} {
  for (let size = start; size >= min; size -= 2) {
    g.font = font(size);
    const lines = wrap(g, text, maxW);
    if (lines.length <= maxLines) return {size, lines};
  }
  g.font = font(min);
  return {size: min, lines: wrap(g, text, maxW)};
}

async function loadImage(url: string): Promise<HTMLImageElement | null> {
  try {
    const img = new Image();
    img.decoding = 'sync';
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('img'));
      img.src = url;
    });
    return img;
  } catch {
    return null;
  }
}

// الخطوط لازم تكون محمّلة قبل الرسم، وإلا الـcanvas يستعمل خط النظام وتبان مختلفة
async function readyFonts(sampleAr: string, sampleEn: string) {
  try {
    const f = (document as any).fonts;
    if (!f) return;
    await Promise.all([
      f.load('700 84px "IBM Plex Sans Arabic"', sampleAr),
      f.load('600 56px "IBM Plex Sans Arabic"', sampleAr),
      f.load('400 38px "IBM Plex Sans Arabic"', sampleAr),
      f.load('700 84px Inter', sampleEn),
      f.load('400 44px Inter', sampleEn),
    ]);
    await f.ready;
  } catch {}
}

function drawQr(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, pad: number) {
  g.save();
  g.fillStyle = '#fff';
  rrect(g, x, y, size, size, 26);
  g.fill();
  let n = 0;
  let dark: (r: number, c: number) => boolean = () => false;
  try {
    const qr = (qrcode as any)(0, 'M');
    qr.addData(text);
    qr.make();
    n = qr.getModuleCount();
    dark = (r, c) => qr.isDark(r, c);
  } catch {
    n = 0;
  }
  if (n) {
    const box = size - pad * 2;
    const cell = box / n;
    g.fillStyle = '#12172b';
    for (let r = 0; r < n; r += 1)
      for (let c = 0; c < n; c += 1)
        if (dark(r, c)) g.fillRect(x + pad + c * cell, y + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
  }
  g.restore();
}

/** ترسم البطاقة وترجع PNG. */
export async function renderCardPng(data: CardData): Promise<Blob> {
  await readyFonts(data.ar, data.en);
  const mascot = await loadImage(BASE + '/mascot/hero-reindeer-wave.webp');

  const c = document.createElement('canvas');
  c.width = CARD_W;
  c.height = CARD_H;
  const g = c.getContext('2d');
  if (!g) throw new Error('no canvas');

  // خلفية الهوية البنفسجية
  const bg = g.createLinearGradient(0, 0, 320, CARD_H);
  bg.addColorStop(0, '#3d31b8');
  bg.addColorStop(0.45, '#5b4ee0');
  bg.addColorStop(1, '#7b72f2');
  g.fillStyle = bg;
  g.fillRect(0, 0, CARD_W, CARD_H);
  g.fillStyle = 'rgba(255,255,255,.06)';
  g.beginPath();
  g.arc(940, 210, 320, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(90, 1700, 300, 0, Math.PI * 2);
  g.fill();

  // الترويسة
  g.textAlign = 'center';
  g.direction = 'rtl';
  g.fillStyle = '#fff';
  g.font = '700 76px ' + AR;
  g.fillText('كَلِّمْني', CARD_W / 2, 178);
  g.fillStyle = 'rgba(255,255,255,.82)';
  g.font = '400 38px ' + AR;
  g.fillText('تعلّم إنجليزي بالليبي', CARD_W / 2, 240);

  // سطر علوي: شنو صار بالضبط (صادق: قالها ولا بس جرّبها)
  g.fillStyle = 'rgba(255,255,255,.95)';
  g.font = '600 44px ' + AR;
  g.fillText(data.said ? 'قلت جملتي الأولى بالإنجليزي' : 'جرّبت جملة إنجليزي في 60 ثانية', CARD_W / 2, 320);

  // لوحة الجملة
  const px = 72;
  const pw = CARD_W - px * 2;
  const py = 372;
  g.save();
  g.shadowColor = 'rgba(14,10,58,.38)';
  g.shadowBlur = 60;
  g.shadowOffsetY = 26;
  g.fillStyle = '#fff';
  rrect(g, px, py, pw, 800, 56);
  g.fill();
  g.restore();

  // شريحة المستوى
  g.direction = 'rtl';
  g.font = '500 32px ' + AR;
  const chip = 'جملة من مستوى A1';
  const chipW = g.measureText(chip).width + 64;
  g.fillStyle = '#f0efff';
  rrect(g, CARD_W / 2 - chipW / 2, py + 54, chipW, 62, 31);
  g.fill();
  g.fillStyle = '#4b3fd6';
  g.textBaseline = 'middle';
  g.fillText(chip, CARD_W / 2, py + 86);

  // الجملة الإنجليزية
  g.direction = 'ltr';
  g.textBaseline = 'alphabetic';
  const en = fit(g, data.en, (s) => '700 ' + s + 'px ' + EN, pw - 120, 3, 88, 52);
  g.font = '700 ' + en.size + 'px ' + EN;
  g.fillStyle = '#141a2e';
  let y = py + 200;
  for (const line of en.lines) {
    g.fillText(line, CARD_W / 2, y);
    y += en.size * 1.2;
  }

  // فاصل
  y += 26;
  g.strokeStyle = '#eae8fb';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(px + 110, y);
  g.lineTo(px + pw - 110, y);
  g.stroke();

  // الترجمة الليبية
  g.direction = 'rtl';
  const ar = fit(g, data.ar, (s) => '600 ' + s + 'px ' + AR, pw - 120, 2, 58, 40);
  g.font = '600 ' + ar.size + 'px ' + AR;
  g.fillStyle = '#2b3150';
  y += 76;
  for (const line of ar.lines) {
    g.fillText(line, CARD_W / 2, y);
    y += ar.size * 1.35;
  }

  // القالب: أهم حاجة في البطاقة — اللي يتعلمها المستخدم
  y += 34;
  g.fillStyle = '#8b90a6';
  g.font = '400 30px ' + AR;
  g.fillText('القالب اللي تبدّل فيه', CARD_W / 2, y);
  y += 62;
  g.direction = 'ltr';
  const fr = fit(g, data.frame, (s) => '700 ' + s + 'px ' + EN, pw - 140, 1, 46, 30);
  g.font = '700 ' + fr.size + 'px ' + EN;
  g.fillStyle = '#4b3fd6';
  g.fillText(fr.lines[0], CARD_W / 2, y);

  // الغزال على اليمين تحت
  if (mascot && mascot.width > 0) {
    const h = 560;
    const w = (mascot.width / mascot.height) * h;
    g.drawImage(mascot, CARD_W - 40 - w, CARD_H - 60 - h, w, h);
  }

  // الـQR على الشمال تحت
  const qs = 232;
  const qx = 78;
  const qy = 1470;
  drawQr(g, SITE, qx, qy, qs, 22);
  g.direction = 'rtl';
  g.fillStyle = '#fff';
  g.font = '600 34px ' + AR;
  g.textAlign = 'center';
  g.fillText('امسح وجرّب', qx + qs / 2, qy + qs + 56);

  // التوقيع
  g.fillStyle = 'rgba(255,255,255,.78)';
  g.font = '400 34px ' + EN;
  g.textAlign = 'center';
  g.direction = 'ltr';
  g.fillText('kalimni.pages.dev', CARD_W / 2, CARD_H - 56);

  const blob = await new Promise<Blob | null>((res) => c.toBlob((b) => res(b), 'image/png'));
  if (!blob) throw new Error('png failed');
  return blob;
}
