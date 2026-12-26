'use client';
// سمع الكلام على السيرفر: Cloudflare Worker + Whisper (Workers AI، الطبقة المجانية).
// للمتصفحات اللي ما فيهاش SpeechRecognition (متصفحات هواوي مثلًا): نسجّلوا الصوت
// ونرفعوه، يرجع نص، ونقارنوه بجملة الدرس. الصوت ما يتخزّنش (zero retention).
// ويب فقط: داخل التطبيق (IS_APP) ما نستعملوهش — التطبيق عندو تعرّف التلفون.
import {IS_APP} from './base';

const DEFAULT_ENDPOINT = 'https://kalimni-asr.abcrainbowclub.workers.dev';
const ENDPOINT = (process.env.NEXT_PUBLIC_ASR_ENDPOINT || DEFAULT_ENDPOINT).trim().replace(/\/+$/, '');
const TIMEOUT_MS = 20000;
const MAX_BYTES = 3.5 * 1024 * 1024;

export type CloudWord = { word: string; start: number; end: number };
export type CloudFail = 'off' | 'offline' | 'long' | 'network' | 'timeout' | 'quota' | 'busy' | 'server' | 'empty';
export type CloudAsr =
  | { ok: true; text: string; words: CloudWord[]; model: string }
  | { ok: false; reason: CloudFail; detail?: string };

// السبب بكلام ليبي واضح: المتعلم لازم يعرف علاش ما سمعناش، ماشي «صار خطأ»
export function cloudFailText(r: CloudFail): string {
  if (r === 'offline') return 'مافماش نت.';
  if (r === 'long') return 'التسجيل طويل.';
  if (r === 'timeout') return 'الخدمة تأخرت.';
  if (r === 'quota') return 'خدمة السمع مشغولة توا.';
  if (r === 'busy' || r === 'server') return 'خدمة السمع ما ردّتش.';
  if (r === 'empty') return 'ما سمعناش كلام.';
  if (r === 'off') return 'السمع على السيرفر ماشي مفعّل في النسخة هذي.';
  return 'ما قدرناش نرفعوا التسجيل.';
}

export function cloudAvailable(): boolean {
  try {
    if (IS_APP || !ENDPOINT) return false;
    return typeof fetch === 'function';
  } catch {
    return false;
  }
}

// نرفعوا التسجيل ونستنّوا النص. ما نرميوش استثناء: كل فشل يرجع سبب.
export async function transcribeCloud(blob: Blob): Promise<CloudAsr> {
  if (!cloudAvailable()) return { ok: false, reason: 'off' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, reason: 'offline' };
  if (!blob || !blob.size) return { ok: false, reason: 'empty' };
  if (blob.size > MAX_BYTES) return { ok: false, reason: 'long' };

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch {} }, TIMEOUT_MS) : null;
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      signal: ctrl ? ctrl.signal : undefined,
      headers: { 'content-type': blob.type || 'audio/webm' },
      body: blob,
    });
    if (res.status === 413) return { ok: false, reason: 'long' };
    if (res.status === 429) return { ok: false, reason: 'quota' };
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const code = data && data.error && data.error.code;
      return { ok: false, reason: res.status >= 500 ? 'busy' : 'server', detail: code };
    }
    if (!data || data.ok !== true) return { ok: false, reason: 'server' };
    const text = String((data.data && data.data.text) || '').trim();
    const raw = data.data && data.data.words;
    const words: CloudWord[] = Array.isArray(raw)
      ? raw
          .map((w: any) => ({ word: String((w && w.word) || '').trim(), start: Number(w && w.start) || 0, end: Number(w && w.end) || 0 }))
          .filter((w: CloudWord) => w.word.length > 0)
      : [];
    if (!text) return { ok: false, reason: 'empty' };
    return { ok: true, text, words, model: String((data.data && data.data.model) || '') };
  } catch (e: any) {
    const aborted = e && (e.name === 'AbortError' || e.code === 20);
    return { ok: false, reason: aborted ? 'timeout' : 'network' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
