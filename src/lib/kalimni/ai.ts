// Gemini access for the learning tools (Tiny Lesson, Word Cam, Slang Hang).
//
// The app is a static export (GitHub Pages + a Capacitor WebView), so it has no
// server to keep a key on. Every call goes to our own Cloudflare Worker, which
// holds the key and owns the scope lock: the assistant only answers about the
// English content that ships inside كَلِّمْني. See worker/kalimni-ai.js.

const CACHE_STORAGE = 'kalimni:ai-cache';
const USES_STORAGE = 'kalimni:ai-uses';
const CACHE_MAX = 40;
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const DAILY_PER_DEVICE = 15;

const ENDPOINT = (process.env.NEXT_PUBLIC_AI_ENDPOINT || '').trim();

export type AiErrorCode = 'no-endpoint' | 'quota' | 'device-limit' | 'network' | 'bad-answer' | 'server' | 'bad-image' | 'timeout';

export class AiError extends Error {
  code: AiErrorCode;
  constructor(code: AiErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'AiError';
  }
}

// The message the learner sees. Libyan Arabic, and it always says what to do next.
export const aiMessage = (e: unknown): string => {
  const code = e instanceof AiError ? e.code : 'server';
  if (code === 'no-endpoint') return 'أدوات الذكاء ما مفعّلة في هذه النسخة.';
  if (code === 'quota') return 'خلصت حصة اليوم المجانية. جرّب بعد شوية ولا بكرة.';
  if (code === 'device-limit') return 'وصلت لحدك اليومي (' + DAILY_PER_DEVICE + ' توليدة). نرجعوا بكرة.';
  if (code === 'network') return 'ما وصلناش للنت. راجع اتصالك وعاود.';
  if (code === 'bad-image') return 'الصورة ما تنفهمتش. جرّب صورة ثانية.';
  if (code === 'timeout') return 'الخدمة تأخرت شوية. عاود جرّب.';
  if (code === 'bad-answer') return 'الرد ما جاءش بالشكل. عاود جرّب.';
  return 'صار خطأ في الخدمة. عاود جرّب بعد شوية.';
};

// ---- per-device daily cap ---------------------------------------------------
// One shared free quota sits behind the worker, so a single device cannot spend
// the whole day on everyone else.
const today = (): string => {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
};

export const usesLeft = (): number => {
  try {
    const raw = JSON.parse(localStorage.getItem(USES_STORAGE) || '{}');
    if (raw.day !== today()) return DAILY_PER_DEVICE;
    return Math.max(0, DAILY_PER_DEVICE - (Number(raw.n) || 0));
  } catch {
    return DAILY_PER_DEVICE;
  }
};

const countUse = (): void => {
  try {
    const raw = JSON.parse(localStorage.getItem(USES_STORAGE) || '{}');
    const n = raw.day === today() ? (Number(raw.n) || 0) : 0;
    localStorage.setItem(USES_STORAGE, JSON.stringify({ day: today(), n: n + 1 }));
  } catch {}
};

// ---- cache -----------------------------------------------------------------
// The same situation or the same photo should never cost two requests.
type CacheEntry = { at: number; value: unknown };
type CacheMap = Record<string, CacheEntry>;

const readCache = (): CacheMap => {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_STORAGE) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
};

const cacheKey = (tool: string, input: string, image?: string): string => {
  let h = 2166136261;
  const s = tool + '|' + input + '|' + (image ? image.slice(0, 512) + image.length : '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return tool + '-' + h.toString(16);
};

const cacheGet = (key: string): unknown | null => {
  const hit = readCache()[key];
  if (!hit || typeof hit.at !== 'number') return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) return null;
  return hit.value;
};

const cacheSet = (key: string, value: unknown): void => {
  try {
    const map = readCache();
    map[key] = { at: Date.now(), value };
    const keys = Object.keys(map).sort((a, b) => (map[b].at || 0) - (map[a].at || 0));
    for (const k of keys.slice(CACHE_MAX)) delete map[k];
    localStorage.setItem(CACHE_STORAGE, JSON.stringify(map));
  } catch {}
};

// ---- transport -------------------------------------------------------------

export type Refusal = {
  isRefusal: true;
  refusalMessage: string;
  lessonTitle?: string;
  lessonLevel?: string;
};

export const isRefusal = (v: unknown): v is Refusal => !!v && (v as Refusal).isRefusal === true;

async function callWorker<T>(payload: Record<string, unknown>, opts: { cacheKey?: string; image?: string } = {}): Promise<T> {
  if (!ENDPOINT) throw new AiError('no-endpoint', 'missing endpoint');

  const ck = opts.cacheKey;
  if (ck) {
    const hit = cacheGet(ck);
    if (hit) return hit as T;
  }

  if (usesLeft() <= 0) throw new AiError('device-limit', 'device limit reached');

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new AiError('network', 'fetch failed');
  }

  let body: any = null;
  try {
    body = await res.json();
  } catch {}

  if (!res.ok || !body || body.ok !== true) {
    const code = body && body.error && body.error.code;
    if (res.status === 429 || code === 'quota') throw new AiError('quota', 'quota');
    if (code === 'bad-image') throw new AiError('bad-image', 'bad image');
    if (code === 'empty') throw new AiError('bad-answer', 'empty');
    if (code === 'timeout' || res.status === 504) throw new AiError('timeout', 'timeout');
    throw new AiError('server', `${res.status} ${code || ''}`);
  }

  countUse();
  const value = body.data as T;
  if (ck) cacheSet(ck, value);
  return value;
}

// ---- the three tools -------------------------------------------------------

export type LessonWord = { en: string; ar: string; said: string; ex: string; exAr: string };
export type LessonSentence = { en: string; ar: string };
export type LessonLine = { who: string; en: string; ar: string };
export type TinyLesson = {
  isRefusal?: false;
  title: string;
  words: LessonWord[];
  sentences: LessonSentence[];
  dialogue: LessonLine[];
  tip: string;
};

export async function tinyLesson(situation: string, level: string): Promise<TinyLesson | Refusal> {
  return callWorker<TinyLesson | Refusal>(
    { tool: 'lesson', situation, level },
    { cacheKey: cacheKey('lesson', situation.trim() + '|' + level) }
  );
}

export type CameraWord = {
  isRefusal?: false;
  word: string;
  ar: string;
  said: string;
  kind: string;
  ex: string;
  exAr: string;
  more: { en: string; ar: string }[];
};

export async function wordCam(image: { mime: string; data: string }): Promise<CameraWord | Refusal> {
  return callWorker<CameraWord | Refusal>(
    { tool: 'cam', image },
    { cacheKey: cacheKey('cam', '', image.data), image: image.data }
  );
}

export type HangTurn = {
  isRefusal?: false;
  offTopic?: boolean;
  offTopicNote?: string;
  reply: string;
  replyAr: string;
  phrases: { en: string; ar: string }[];
  hint: string;
};
export type HangMessage = { role: 'you' | 'them'; text: string; ar?: string; phrases?: { en: string; ar: string }[] };

export async function slangHang(
  situation: string,
  history: HangMessage[],
  learnerText: string,
  level = 'A2'
): Promise<HangTurn | Refusal> {
  return callWorker<HangTurn | Refusal>({ tool: 'hang', situation, level, history, text: learnerText });
}
