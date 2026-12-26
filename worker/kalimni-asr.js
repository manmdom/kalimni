/**
 * كَلِّمْني — سمع الكلام (Cloudflare Worker، الطبقة المجانية).
 *
 * المتصفحات اللي ما فيهاش SpeechRecognition (متصفح هواوي مثلًا) ما تقدرش تسمع
 * المتعلم. الـWorker هذا يستقبل التسجيل ويحوّله نص بـWhisper على Workers AI،
 * ويرجّع النص للصفحة اللي تقارنو بجملة الدرس. الصوت ما يتخزّنش (zero retention).
 *
 * Deploy: wrangler deploy --config worker/wrangler-asr.toml
 *   binding: AI  (Workers AI)
 *   vars:    ALLOWED_ORIGIN (comma separated), ASR_MODEL (optional)
 *
 * Request:  POST, body = الصوت خام (content-type: audio/*) أو JSON {"audio":"<base64>"}
 * Response: { ok:true, data:{ text, words:[{word,start,end}], model } }
 *           { ok:false, error:{ code, message } }
 */

const MAX_BYTES = 4 * 1024 * 1024; // ~دقيقة ونص بصوت مضغوط: كافي لجملة درس
const MODELS = ['@cf/openai/whisper-large-v3-turbo', '@cf/openai/whisper'];

const cors = (origin) => ({
  'Access-Control-Allow-Origin': origin || '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Max-Age': '86400',
});

const json = (body, status, origin) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'content-type': 'application/json; charset=utf-8' } });

const fail = (code, message, origin, status = 400) => json({ ok: false, error: { code, message } }, status, origin);

function allowedOrigin(env, request) {
  const raw = (env.ALLOWED_ORIGIN || 'https://kalimni.pages.dev,https://www.kalimni.pages.dev,http://localhost:3000,http://localhost:4000').trim();
  if (raw === '*') return '*';
  const origin = request.headers.get('origin') || '';
  const list = raw.split(',').map((s) => s.trim()).filter(Boolean);
  if (!origin) return list[0] || '*';
  return list.includes(origin) ? origin : list[0] || '';
}

// Uint8Array → base64 بلا ما نستعملو Buffer (مافماش في Workers)
function toBase64(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

async function readAudio(request) {
  const type = (request.headers.get('content-type') || '').toLowerCase();
  if (type.includes('application/json')) {
    const body = await request.json().catch(() => null);
    const b64 = body && typeof body.audio === 'string' ? body.audio : '';
    if (!b64) return { error: ['bad-audio', 'ما وصلناش صوت في الطلب.'] };
    // 4MB من الصوت ≈ 5.4MB base64
    if (b64.length > MAX_BYTES * 1.4) return { error: ['too-big', 'التسجيل طويل. سجّل جملة قصيرة.'] };
    return { base64: b64, bytes: () => { const bin = atob(b64); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; } };
  }
  if (!type.startsWith('audio/') && !type.startsWith('video/') && !type.includes('octet-stream')) {
    return { error: ['bad-type', 'الطلب لازم يكون صوت.'] };
  }
  const buf = await request.arrayBuffer();
  if (!buf || !buf.byteLength) return { error: ['bad-audio', 'التسجيل فاضي.'] };
  if (buf.byteLength > MAX_BYTES) return { error: ['too-big', 'التسجيل طويل. سجّل جملة قصيرة.'] };
  const bytes = new Uint8Array(buf);
  return { base64: toBase64(bytes), bytes: () => bytes };
}

function tidyWords(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((w) => ({
      word: String((w && (w.word ?? w.text)) || '').trim(),
      start: Number(w && w.start) || 0,
      end: Number(w && w.end) || 0,
    }))
    .filter((w) => w.word.length > 0)
    .slice(0, 400);
}

// turbo ياخذ الصوت base64، والنسخة العادية تاخذ مصفوفة بايتات — كل واحد شكل إدخال مختلف.
const isTurbo = (model) => /turbo/i.test(model);

async function runModel(env, model, audio) {
  const input = isTurbo(model)
    ? {
        audio: audio.base64,
        task: 'transcribe',
        language: 'en',
        // الجمل قصيرة: نقصّوا الهلوسة على السكوت والملفات الفاضية
        vad_filter: true,
        condition_on_previous_text: false,
      }
    : { audio: Array.from(audio.bytes()), task: 'transcribe', language: 'en' };
  const out = await env.AI.run(model, input);
  if (!out || typeof out !== 'object') return { error: ['empty', 'ما رجعش نص.'] };
  const text = String(out.text || '').trim();
  // turbo يرجع الكلمات جوّا segments[].words، والعادي يرجعها في words فوق.
  const segWords = Array.isArray(out.segments) ? out.segments.flatMap((s) => (s && Array.isArray(s.words) ? s.words : [])) : [];
  const words = out.words && out.words.length ? out.words : segWords.length ? segWords : (out.transcription_info && out.transcription_info.words);
  return { text, words: tidyWords(words), model };
}

export default {
  async fetch(request, env) {
    const origin = allowedOrigin(env, request);
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (request.method !== 'POST') return fail('method', 'POST only', origin, 405);
    if (!env.AI) return fail('config', 'AI binding is not set on the worker', origin, 500);

    const audio = await readAudio(request);
    if (audio.error) return fail(audio.error[0], audio.error[1], origin, audio.error[0] === 'too-big' ? 413 : 400);

    const preferred = (env.ASR_MODEL || '').trim();
    const models = preferred ? [preferred, ...MODELS.filter((m) => m !== preferred)] : MODELS;

    let lastError = null;
    for (const model of models) {
      try {
        const out = await runModel(env, model, audio);
        if (out.error) { lastError = out.error; continue; }
        return json({ ok: true, data: { text: out.text, words: out.words, model: out.model } }, 200, origin);
      } catch (e) {
        const msg = String((e && e.message) || e || '');
        lastError = ['upstream', msg.slice(0, 160)];
        // الموديل مش موجود في الحساب: جرّب اللي بعده
        if (/no such model|not found|8007|5016/i.test(msg)) continue;
        // حصة/ضغط على الخدمة: ما نعاودوش على موديل ثاني
        if (/quota|429|rate|capacity|3040|3036/i.test(msg)) return fail('quota', 'الخدمة مشغولة توا. عاود بعد شوية.', origin, 429);
        return fail('upstream', 'ما قدرناش نسمعوا التسجيل. عاود جرّب.', origin, 502);
      }
    }
    return fail('upstream', 'ما قدرناش نسمعوا التسجيل. عاود جرّب.', origin, 502);
  },
};
