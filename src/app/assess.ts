// تقييم النطق بلا سيرفر وبلا فلوس: نتعرّف على الكلام اللي قاله المتعلم (Web Speech API
// من المتصفح، أو الميكروفون تاع التلفون في التطبيق)، ونقارنو كلماته بكلمات الجملة.
export type Verdict = 'clear' | 'almost' | 'again';

export type Take = {
  method: 'speech' | 'signal';
  level: Verdict;
  label: string;
  accuracy: number;      // 0..1 نسبة الكلمات اللي طابقت
  missed: string[];      // كلمات الجملة اللي ما تنطقتش ولا تنطقت غالط
  pace: 'slow' | 'fast' | 'ok';
  note: string;
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);

// أطول تطابق متتالي (LCS) بين كلمات الجملة وكلمات اللي انسمع
function lcs(a: string[], b: string[]): number[] {
  const n = a.length, m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const idx: number[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { idx.push(i); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return idx;
}

export function assessSpeech(target: string, transcript: string, durationMs: number): Take {
  const tw = norm(target), hw = norm(transcript);
  const hit = lcs(tw, hw);
  const accuracy = tw.length ? hit.length / tw.length : 0;
  const missed = tw.filter((_, i) => !hit.includes(i));
  const wps = durationMs > 0 ? tw.length / (durationMs / 1000) : 0;
  const pace: Take['pace'] = wps > 0 && wps < 1.2 ? 'slow' : wps > 4.5 ? 'fast' : 'ok';
  const paceApplies = tw.length >= 4;
  const level: Verdict = accuracy >= 0.85 && (!paceApplies || pace === 'ok') ? 'clear' : accuracy >= 0.6 ? 'almost' : 'again';
  const label = level === 'clear' ? 'واضحة' : level === 'almost' ? 'تقريباً' : 'نعاودو';
  let note = '';
  if (level === 'clear') note = 'نطقت ' + Math.round(accuracy * 100) + '% من الكلمات صح — هكذا بالضبط.';
  else if (missed.length) note = 'ما سمعناش: ' + missed.slice(0, 6).join(' · ');
  else note = 'السرعة مش مناسبة — قولها بسرعة طبيعية.';
  if (paceApplies && pace === 'slow' && level !== 'clear') note = note + ' (بطيء شوية)';
  if (paceApplies && pace === 'fast' && level !== 'clear') note = note + ' (سريع شوية)';
  return { method: 'speech', level, label, accuracy, missed, pace, note };
}

// كي ما يكونش فمّا تعرّف على الكلام: نقيسو المدة والصوت برك، ونقولوا صراحة إن التقييم تقريبي
export async function assessSignal(blob: Blob, target: string): Promise<Take> {
  const words = norm(target).length;
  let dur = 0, rms = 0;
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    dur = buf.duration;
    const data = buf.getChannelData(0);
    let sum = 0;
    for (let i = 0; i < data.length; i += 64) sum += data[i] * data[i];
    rms = Math.sqrt(sum / Math.ceil(data.length / 64));
    ctx.close();
  } catch {}
  const wps = dur > 0 ? words / dur : 0;
  if (rms < 0.005) {
    return { method: 'signal', level: 'again', label: 'نعاودو', accuracy: 0, missed: [], pace: 'ok',
      note: 'ما سمعناش صوت في التسجيل — تأكد المايك قريب منك وجرّب مرة ثانية.' };
  }
  const level: Verdict = wps >= 1.1 && wps <= 4.8 ? 'almost' : 'again';
  return {
    method: 'signal', level, label: level === 'almost' ? 'تقريباً' : 'نعاودو', accuracy: 0, missed: [],
    pace: wps < 1.1 ? 'slow' : wps > 4.8 ? 'fast' : 'ok',
    note: 'المتصفح هذا ما فيهش التعرّف على الكلام، فقارنّا المدة والصوت برك (' + dur.toFixed(1) + ' ثانية). التقييم تقريبي — جرّب من التطبيق باش نحسبوا الكلمات.',
  };
}

// كتابة النطق بالحروف العربية: مساعدة مباشرة للمتعلم باش يعرف كيف يقول الكلمة
const AR_RULES: [RegExp, string][] = [
  [/tion\b/g, 'شن'], [/sion\b/g, 'ژن'], [/ough\b/g, 'وف'], [/augh\b/g, 'اف'],
  [/ight\b/g, 'ايت'], [/eigh/g, 'اي'], [/tch/g, 'تش'], [/ch/g, 'تش'], [/sh/g, 'ش'],
  [/th/g, 'ث'], [/ph/g, 'ف'], [/wh/g, 'و'], [/ck/g, 'ك'], [/ng\b/g, 'نغ'], [/qu/g, 'كو'],
  [/oo/g, 'و'], [/ee/g, 'ي'], [/ea/g, 'ي'], [/ai/g, 'ي'], [/ay/g, 'ي'], [/oa/g, 'و'],
  [/ou/g, 'او'], [/ow\b/g, 'و'], [/oi/g, 'وي'], [/oy/g, 'وي'], [/au/g, 'و'], [/aw/g, 'و'],
  [/er\b/g, 'ر'], [/ar\b/g, 'ار'], [/or\b/g, 'ور'],
  [/x/g, 'كس'],
  [/a/g, 'ا'], [/b/g, 'ب'], [/c/g, 'ك'], [/d/g, 'د'], [/e/g, 'ِ'], [/f/g, 'ف'], [/g/g, 'غ'],
  [/h/g, 'ه'], [/i/g, 'ي'], [/j/g, 'ج'], [/k/g, 'ك'], [/l/g, 'ل'], [/m/g, 'م'], [/n/g, 'ن'],
  [/o/g, 'و'], [/p/g, 'ب'], [/q/g, 'ق'], [/r/g, 'ر'], [/s/g, 'س'], [/t/g, 'ت'], [/u/g, 'ا'],
  [/v/g, 'ف'], [/w/g, 'و'], [/y/g, 'ي'], [/z/g, 'ز'],
];
export function arSpell(en: string): string {
  let w = en.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length > 3 && /e$/.test(w)) w = w.slice(0, -1);
  let out = w;
  for (const [re, ar] of AR_RULES) out = out.replace(re, ar);
  return out.replace(/ـ+/g, '');
}
