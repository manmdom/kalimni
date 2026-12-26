// مقارنة صوتية بين تسجيل المتعلم والتسجيل الأصلي للجملة (MFCC + DTW).
// علاش: Whisper يطبّع النطق الغالط لأقرب كلمة معروفة، فالنص وحدو ما يكشف «letter» تنطقت
// «ladder». هنا نقارنوا الصوت نفسه: بصمة طيفية (MFCC) لكل 10 مللي ثانية، ونلصقوا
// التسجيلين بـDTW (يتجاوز اختلاف السرعة)، ونطلّعوا تشابه 0..100.
// كل شي في المتصفح: بلا سيرفر، بلا موديلات، بلا تحميل زايد. الملف الأصلي mp3 موجود في الموقع.
//
// الحدود: المتكلم مختلف (صوت TTS مقابل المتعلم)، فالمقارنة على شكل الكلام ماشي على هوية
// الصوت: نطرحوا متوسط كل معامل (CMN) باش نحيّدوا لون الصوت، ونقارنوا الحركة.

const SR = 16000;
const WIN = 400;   // 25ms
const HOP = 160;   // 10ms
const NFFT = 512;
const NMEL = 26;
const NCEP = 13;

export type Feats = { frames: Float32Array[]; dur: number };

// ---- FFT (radix-2) ----
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; const u = im[i]; im[i] = im[j]; im[j] = u; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k], ai = im[i + k];
        const br = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const bi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ar + br; im[i + k] = ai + bi;
        re[i + k + len / 2] = ar - br; im[i + k + len / 2] = ai - bi;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

const hz2mel = (f: number) => 2595 * Math.log10(1 + f / 700);
const mel2hz = (m: number) => 700 * (Math.pow(10, m / 2595) - 1);

function melBank(): number[][] {
  const lo = hz2mel(80), hi = hz2mel(7600);
  const pts: number[] = [];
  for (let i = 0; i < NMEL + 2; i++) pts.push(mel2hz(lo + ((hi - lo) * i) / (NMEL + 1)));
  const bin = (f: number) => Math.floor(((NFFT + 1) * f) / SR);
  const bank: number[][] = [];
  for (let m = 1; m <= NMEL; m++) {
    const f0 = bin(pts[m - 1]), f1 = bin(pts[m]), f2 = bin(pts[m + 1]);
    const w = new Array(NFFT / 2 + 1).fill(0);
    for (let k = f0; k < f1; k++) if (f1 > f0) w[k] = (k - f0) / (f1 - f0);
    for (let k = f1; k < f2; k++) if (f2 > f1) w[k] = (f2 - k) / (f2 - f1);
    bank.push(w);
  }
  return bank;
}
const BANK = melBank();
const DCT: number[][] = Array.from({ length: NCEP }, (_, i) =>
  Array.from({ length: NMEL }, (_, j) => Math.cos((Math.PI * i * (j + 0.5)) / NMEL))
);

// تحويل عيّنات 16k أحادية → معاملات MFCC مع CMN (كل معامل مركز على صفر)
export function features(samples: Float32Array, sampleRate: number): Feats {
  let x = samples;
  if (sampleRate !== SR) x = resample(samples, sampleRate, SR);
  // طرح المتوسط (pre-emphasis) وتطبيع المستوى
  const y = new Float32Array(x.length);
  let peak = 0;
  for (let i = 0; i < x.length; i++) { const v = i ? x[i] - 0.97 * x[i - 1] : x[i]; y[i] = v; const a = Math.abs(v); if (a > peak) peak = a; }
  if (peak > 0) for (let i = 0; i < y.length; i++) y[i] /= peak;

  const hamm = new Float64Array(WIN);
  for (let i = 0; i < WIN; i++) hamm[i] = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (WIN - 1));

  const nFrames = Math.max(1, 1 + Math.floor((y.length - WIN) / HOP));
  const frames: Float32Array[] = [];
  const re = new Float64Array(NFFT), im = new Float64Array(NFFT);
  for (let f = 0; f < nFrames; f++) {
    const off = f * HOP;
    re.fill(0); im.fill(0);
    for (let i = 0; i < WIN; i++) re[i] = (y[off + i] || 0) * hamm[i];
    fft(re, im);
    const pow = new Float64Array(NFFT / 2 + 1);
    for (let k = 0; k <= NFFT / 2; k++) pow[k] = re[k] * re[k] + im[k] * im[k];
    const logmel = new Float64Array(NMEL);
    for (let m = 0; m < NMEL; m++) {
      let s = 0;
      const w = BANK[m];
      for (let k = 0; k < w.length; k++) s += w[k] * pow[k];
      logmel[m] = Math.log(s + 1e-10);
    }
    const c = new Float32Array(NCEP);
    for (let i = 0; i < NCEP; i++) {
      let s = 0;
      for (let j = 0; j < NMEL; j++) s += DCT[i][j] * logmel[j];
      c[i] = s;
    }
    frames.push(c);
  }
  // CMVN: نحيّدوا لون الصوت (المتكلم) ونسيبوا شكل الكلام — متوسط وتباين لكل معامل
  const mean = new Float32Array(NCEP), std = new Float32Array(NCEP);
  for (const fr of frames) for (let i = 0; i < NCEP; i++) mean[i] += fr[i] / frames.length;
  for (const fr of frames) for (let i = 0; i < NCEP; i++) std[i] += (fr[i] - mean[i]) * (fr[i] - mean[i]) / frames.length;
  for (let i = 0; i < NCEP; i++) std[i] = Math.sqrt(std[i]) || 1;
  for (const fr of frames) for (let i = 0; i < NCEP; i++) fr[i] = (fr[i] - mean[i]) / std[i];
  return { frames, dur: x.length / SR };
}

function resample(x: Float32Array, from: number, to: number): Float32Array {
  const ratio = from / to;
  const n = Math.max(1, Math.floor(x.length / ratio));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * ratio, i0 = Math.floor(p), frac = p - i0;
    out[i] = (x[i0] || 0) * (1 - frac) + (x[i0 + 1] || 0) * frac;
  }
  return out;
}

// نقصّوا السكوت من الطرفين: بداية ونهاية الكلام برك هي اللي تهم
export function trimSilence(samples: Float32Array, sampleRate: number): Float32Array {
  const hop = Math.floor(sampleRate * 0.02);
  const n = Math.floor(samples.length / hop);
  if (n < 3) return samples;
  const e: number[] = [];
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < hop; j++) { const v = samples[i * hop + j] || 0; s += v * v; }
    e.push(Math.sqrt(s / hop));
  }
  const max = Math.max(...e);
  if (max <= 0) return samples;
  const thr = max * 0.08;
  let a = 0, b = n - 1;
  while (a < n && e[a] < thr) a++;
  while (b > a && e[b] < thr) b--;
  const start = Math.max(0, (a - 2) * hop), end = Math.min(samples.length, (b + 3) * hop);
  return samples.slice(start, end);
}

// مسافة جيب التمام: تتجاوز فرق الحجم بين صوتين وتقارن الشكل برك (0 = نفس الشكل)
const dist = (a: Float32Array, b: Float32Array): number => {
  let dot = 0, na = 0, nb = 0;
  for (let i = 1; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  if (!na || !nb) return 1;
  return 1 - dot / Math.sqrt(na * nb);
};

// DTW مع نافذة (Sakoe-Chiba): يسمح بسرعة مختلفة بين الأصل والمتعلم
export function dtw(a: Float32Array[], b: Float32Array[]): number {
  const n = a.length, m = b.length;
  if (!n || !m) return Infinity;
  // النافذة لازم تكون أوسع من فرق الطول، وإلا المسار ما يوصلش للنهاية
  const band = Math.max(24, Math.abs(n - m) + 12, Math.round(0.3 * Math.max(n, m)));
  const INF = Infinity;
  let prev = new Float64Array(m + 1).fill(INF);
  let cur = new Float64Array(m + 1).fill(INF);
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    cur.fill(INF);
    const j0 = Math.max(1, i - band), j1 = Math.min(m, i + band);
    for (let j = j0; j <= j1; j++) {
      const best = Math.min(prev[j - 1], prev[j], cur[j - 1]);
      if (best === INF) continue;
      cur[j] = dist(a[i - 1], b[j - 1]) + best;
    }
    const t = prev; prev = cur; cur = t;
  }
  const total = prev[m];
  return total === INF ? Infinity : total / (n + m);
}

// التشابه الصوتي 0..100. d≈0.9 = نفس الكلام تقريبًا · d≈2.5 = كلام مختلف.
export function acousticSimilarity(d: number): number {
  if (!isFinite(d)) return 0;
  // معايرة على قياسات حقيقية (TTS أصلي مقابل TTS ثاني، صوت مختلف):
  // نفس الجملة d≈0.33 · جملة مختلفة d≈0.37 — المنحنى يفصلهم بوضوح
  const v = 100 * Math.exp(-Math.max(0, d - 0.32) / 0.08);
  return Math.round(Math.max(0, Math.min(100, v)));
}

export type Acoustic = { score: number; d: number; durRatio: number };

// يقارنوا عيّنات المتعلم بعيّنات الأصل. يرجع null إذا واحد منهم فاضي.
export function compareAcoustic(learner: Float32Array, learnerRate: number, ref: Float32Array, refRate: number): Acoustic | null {
  if (!learner || !ref || learner.length < 1600 || ref.length < 1600) return null;
  const l = trimSilence(learner, learnerRate);
  const r = trimSilence(ref, refRate);
  const fl = features(l, learnerRate);
  const fr = features(r, refRate);
  const d = dtw(fl.frames, fr.frames);
  const durRatio = fr.dur > 0 ? fl.dur / fr.dur : 1;
  let score = acousticSimilarity(d);
  // مدة بعيدة بزّاف (نص الكلمة ولا ضعفها) = غالبًا ما قالش نفس الحاجة
  if (durRatio < 0.55 || durRatio > 2.1) score = Math.round(score * 0.75);
  return { score, d, durRatio };
}

// ---- المتصفح: فك الترميز وتحميل الأصل -------------------------------------
let ctx: AudioContext | null = null;
function audioCtx(): AudioContext | null {
  try {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    return ctx;
  } catch { return null; }
}

async function decode(blob: Blob): Promise<{ data: Float32Array; rate: number } | null> {
  const c = audioCtx();
  if (!c) return null;
  try {
    const buf = await blob.arrayBuffer();
    const audio = await c.decodeAudioData(buf);
    return { data: audio.getChannelData(0), rate: audio.sampleRate };
  } catch { return null; }
}

const refCache = new Map<string, { data: Float32Array; rate: number } | null>();

export async function loadReference(url: string): Promise<{ data: Float32Array; rate: number } | null> {
  if (!url) return null;
  if (refCache.has(url)) return refCache.get(url) || null;
  try {
    const res = await fetch(url, { cache: 'force-cache' });
    if (!res.ok) { refCache.set(url, null); return null; }
    const out = await decode(await res.blob());
    refCache.set(url, out);
    return out;
  } catch {
    refCache.set(url, null);
    return null;
  }
}

// النتيجة النهائية: تسجيل المتعلم مقابل الأصل. null = ما قدرناش نقارنوا (نبقوا على النص).
export async function acousticFor(learner: Blob, refUrl: string): Promise<Acoustic | null> {
  try {
    const ref = await loadReference(refUrl);
    if (!ref) return null;
    const mine = await decode(learner);
    if (!mine) return null;
    return compareAcoustic(mine.data, mine.rate, ref.data, ref.rate);
  } catch {
    return null;
  }
}
