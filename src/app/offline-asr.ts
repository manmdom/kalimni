'use client';
// تعرّف على الكلام أوفلاين: vosk (WASM) بموديل إنجليزي صغير.
// يخدم على أي تلفون بلا خدمات Google وبلا نت بعد ما يتحمّل الموديل مرة وحدة.
// الموديل مقسوم أربع أجزاء (Pages ما يقبلش ملف أكبر من 25 ميغا) ونتخزّنوا في Cache Storage.
import {BASE} from './base';

const CACHE = 'kalimni-asr'; // يبقى بين التحديثات: الـservice worker ما يمسحوش (شوف scripts/pwa.mjs)
const PARTS = ['/asr/model.part0', '/asr/model.part1', '/asr/model.part2', '/asr/model.part3'];
export const MODEL_BYTES = 41205594; // مجموع الأجزاء الأربعة بالبايت بالضبط (11,000,000 ×3 + 8,205,594)
// الحجم اللي يبان للمتعلم: ميغا عشرية (/1e6) ماشي ميبايت، وإلا 41.2 تطلع «٣٩».
export const MODEL_MB = Math.round(MODEL_BYTES / 1e6);

export type AsrEngine = 'platform' | 'offline' | 'none' | 'checking';

// كلمة وكيفاش سمعناها: conf من 0 لـ1، ووقتها في التسجيل بالثواني
export type WordTiming = { word: string; conf: number; start: number; end: number };

// ليش التعرّف الأوفلاين ما خدمش — باش نقولوا للمتعلم السبب الحقيقي ماشي «ما قدرناش»
export type AsrFail = 'model-missing' | 'wasm' | 'decode' | 'no-audio' | 'timeout' | 'unknown';
export type AsrInfo = { rate: number; channels: number; dur: number; peak: number; rms: number; gain: number; padded: boolean };
export type AsrResult =
  | { ok: true; text: string; words: WordTiming[]; info: AsrInfo }
  | { ok: false; reason: AsrFail; detail: string; info?: AsrInfo };

export function hasPlatformAsr(): boolean {
  try { return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) } catch { return false }
}

export async function modelCached(): Promise<boolean> {
  try {
    if (typeof caches === 'undefined') return false;
    const c = await caches.open(CACHE);
    for (const p of PARTS) { if (!(await c.match(BASE + p))) return false }
    return true;
  } catch { return false }
}

// يحمّل الموديل ويخزّنه؛ onPct من 0 لـ100
export async function downloadModel(onPct: (pct: number) => void): Promise<boolean> {
  try {
    const c = await caches.open(CACHE);
    let done = 0;
    for (const p of PARTS) {
      const url = BASE + p;
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok) return false;
      const buf = await res.arrayBuffer();
      await c.put(url, new Response(buf, { headers: { 'content-type': 'application/octet-stream' } }));
      done += buf.byteLength;
      onPct(Math.min(100, Math.round((done / MODEL_BYTES) * 100)));
    }
    return true;
  } catch { return false }
}

let modelPromise: Promise<any> | null = null;

async function modelUrl(): Promise<string> {
  const c = await caches.open(CACHE);
  const parts: Blob[] = [];
  for (const p of PARTS) {
    const r = await c.match(BASE + p);
    if (!r) throw Object.assign(new Error('model part missing: ' + p), { asr: 'model-missing' as AsrFail });
    parts.push(await r.blob());
  }
  return URL.createObjectURL(new Blob(parts, { type: 'application/gzip' }));
}

async function getModel(): Promise<any> {
  if (!modelPromise) {
    modelPromise = (async () => {
      let Vosk: any;
      try {
        Vosk = await import('vosk-browser');
      } catch (e: any) {
        throw Object.assign(new Error('vosk module failed to load: ' + (e && e.message)), { asr: 'wasm' as AsrFail });
      }
      const url = await modelUrl();
      try {
        return await Vosk.createModel(url);
      } catch (e: any) {
        // الموديل موجود في الكاش بس الـWASM ما اشتغلش (متصفح قديم، ذاكرة قليلة، منع WebAssembly)
        throw Object.assign(new Error('vosk createModel failed: ' + (e && e.message)), { asr: 'wasm' as AsrFail });
      }
    })().catch((e) => { modelPromise = null; throw e });
  }
  return modelPromise;
}

// تحويل التسجيل لـ16 kHz mono جاهز لـvosk: نفكّوا الترميز بمعدّل 16k (المتصفح يعاود ينموذج بفلتر)،
// نخلطوا القنوات، نرفعوا الصوت إذا كان واطي، ونزيدوا صمت صغير في الأول والآخر (VAD يحتاجها).
async function toPcm16k(blob: Blob, gain = 1): Promise<{ pcm: Float32Array; info: AsrInfo } | { fail: AsrFail; detail: string }> {
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  const OAC = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const bytes = await blob.arrayBuffer();
  let buf: AudioBuffer;
  try {
    if (OAC) {
      // decodeAudioData على OfflineAudioContext بـ16k: يعاود ينموذج ويخلط القنوات في خطوة وحدة
      const off = new OAC(1, 16000 * 60, 16000);
      buf = await off.decodeAudioData(bytes);
    } else {
      const ctx = new AC();
      buf = await ctx.decodeAudioData(bytes);
      try { ctx.close() } catch {}
    }
  } catch (e: any) {
    return { fail: 'decode', detail: 'decode: ' + String((e && e.message) || e).slice(0, 120) };
  }
  const channels = buf.numberOfChannels;
  const rate = buf.sampleRate;
  let data: Float32Array;
  if (channels > 1) {
    const a = buf.getChannelData(0), b = buf.getChannelData(1);
    data = new Float32Array(a.length);
    for (let i = 0; i < a.length; i++) data[i] = (a[i] + b[i]) / 2;
  } else {
    data = buf.getChannelData(0);
  }
  if (rate !== 16000) {
    const ratio = rate / 16000;
    const out = new Float32Array(Math.floor(data.length / ratio));
    for (let i = 0; i < out.length; i++) {
      const pos = i * ratio, i0 = Math.floor(pos), i1 = Math.min(i0 + 1, data.length - 1), f = pos - i0;
      out[i] = data[i0] * (1 - f) + data[i1] * f;
    }
    data = out;
  }
  let peak = 0, sum = 0;
  for (let i = 0; i < data.length; i++) { const v = Math.abs(data[i]); if (v > peak) peak = v; sum += data[i] * data[i] }
  const rms = data.length ? Math.sqrt(sum / data.length) : 0;
  if (peak < 0.01) return { fail: 'no-audio', detail: 'silent take (peak ' + peak.toFixed(3) + ')' };
  // رفع الصوت: الذروة 0.95، بحد أقصى 20× (ما نكبّروش الضجيج بلا نهاية)
  const auto = Math.min(0.95 / peak, 20);
  const g = auto * gain;
  const pad0 = Math.round(0.25 * 16000), pad1 = Math.round(0.4 * 16000);
  const pcm = new Float32Array(pad0 + data.length + pad1);
  for (let i = 0; i < data.length; i++) pcm[pad0 + i] = Math.max(-1, Math.min(1, data[i] * g));
  return { pcm, info: { rate, channels, dur: data.length / 16000, peak, rms, gain: g, padded: true } };
}

// يحوّل تسجيل المتعلم لنص إنجليزي مع ثقة كل كلمة ووقتها، ولا يقول علاش فشل.
export async function transcribeDetailed(blob: Blob, opts: { gain?: number } = {}): Promise<AsrResult> {
  const prep = await toPcm16k(blob, opts.gain ?? 1);
  if ('fail' in prep) return { ok: false, reason: prep.fail, detail: prep.detail };
  const { pcm, info } = prep;
  let model: any;
  try {
    model = await getModel();
  } catch (e: any) {
    const reason: AsrFail = (e && e.asr) || 'unknown';
    return { ok: false, reason, detail: String((e && e.message) || e).slice(0, 200), info };
  }
  try {
    // كل محاولة بمُعرّف جديد: ما نعاودوش نستعملوا واحد مسكّر ولا فيه حالة التسجيل اللي فات
    const rec = new model.KaldiRecognizer(16000);
    try { rec.setWords(true) } catch {}
    let text = '';
    let finals = 0;
    let results = 0;
    const dbg: any = { results: 0, finals: 0, info };
    try { (window as any).__asrDebug = dbg } catch {}
    const words: WordTiming[] = [];
    const grab = (m: any) => {
      const r = m && m.result;
      if (r && r.text) text += ' ' + r.text;
      const arr = r && r.result;
      if (Array.isArray(arr)) {
        for (const w of arr) {
          if (!w || !w.word) continue;
          words.push({
            word: String(w.word),
            conf: typeof w.conf === 'number' ? w.conf : 0,
            start: typeof w.start === 'number' ? w.start : 0,
            end: typeof w.end === 'number' ? w.end : 0,
          });
        }
      }
    };
    rec.on('result', (m: any) => { results++; dbg.results = results; grab(m) });
    rec.on('finalresult', (m: any) => { finals++; dbg.finals = finals; grab(m) });
    const step = 16000; // ثانية في المرة: أقل تقطيع، والمحرّك يلقى السياق
    for (let i = 0; i < pcm.length; i += step) {
      rec.acceptWaveformFloat(pcm.subarray(i, Math.min(i + step, pcm.length)), 16000);
      await new Promise((r) => setTimeout(r, 0));
    }
    rec.retrieveFinalResult();
    for (let i = 0; i < 60; i++) {
      if (finals > 0) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    const clean = text.replace(/\s+/g, ' ').trim();
    dbg.words = words.length;
    dbg.text = clean;
    try { rec.remove() } catch {}
    if (!clean) return { ok: false, reason: 'no-audio', detail: 'recogniser heard nothing', info };
    return { ok: true, text: clean, words, info };
  } catch (e: any) {
    return { ok: false, reason: 'wasm', detail: 'recogniser failed: ' + String((e && e.message) || e).slice(0, 160), info };
  }
}

// نفس الشي بس النص برك (للتوافق)
export async function transcribe(blob: Blob): Promise<string | null> {
  const r = await transcribeDetailed(blob);
  return r.ok ? r.text : null;
}

// تشخيص: هل المحرّك يقدر يخدم في المتصفح هذا؟ يرجّع نص ولا سبب الفشل
export async function asrSelfTest(): Promise<AsrResult> {
  try {
    const res = await fetch(BASE + '/audio/' + 'x', { cache: 'no-store' });
    void res;
  } catch {}
  return { ok: false, reason: 'unknown', detail: 'self-test needs a clip; call transcribeDetailed(blob)' };
}

// نقطة فحص للتحقق الآلي: تحميل الموديل وتفريغ ملف صوتي بلا مايك (للاختبار)
try {
  if (typeof window !== 'undefined') {
    (window as any).__kalimniAsr = { modelCached, downloadModel, transcribe, transcribeDetailed };
  }
} catch {}
