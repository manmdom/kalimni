// تقييم النطق بلا سيرفر وبلا فلوس: نتعرّف على الكلام اللي قاله المتعلم (Web Speech API
// من المتصفح، أو الميكروفون متاع التلفون في التطبيق)، ونقارنو كلماته بكلمات الجملة.
// 'unknown' = ما عندناش تعرّف على الكلام: ما نحكموش. حكم مخمّن أسوأ من ما فماش حكم.
export type Verdict = 'clear' | 'almost' | 'again' | 'unknown';

// كلمة من الجملة وكيفاش سمعناها في تسجيل المتعلم
export type Heard = { word: string; conf: number; start: number; end: number };
export type WeakWord = { word: string; conf: number; heard: boolean; known: boolean; start: number; end: number; label: string };

export type Take = {
  method: 'speech' | 'signal';
  // من وين جاء النص: متصفح، تلفون، سيرفر (Worker)، ولا التعرّف الأوفلاين
  source?: 'browser' | 'native' | 'cloud' | 'offline' | 'signal';
  level: Verdict;
  label: string;
  accuracy: number;      // 0..1 نسبة الكلمات اللي طابقت
  missed: string[];      // كلمات الجملة اللي ما تنطقتش ولا تنطقت غالط
  pace: 'slow' | 'fast' | 'ok';
  note: string;
  weak?: WeakWord[];     // كلمات الجملة مرتّبة من الأضعف، من ثقة التعرّف ووقتها
  acoustic?: number;     // التشابه الصوتي مع الأصل (0..100) — MFCC+DTW
  vosk?: string;         // اللي سمعه محرّك Vosk الأوفلاين (التدقيق الأدق)
  heard?: string;        // النص اللي سمعناه فعليًا من تسجيل المتعلم
  report?: Report;       // درجة النطق كلمة بكلمة
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);

// أطول تطابق متتالي (LCS): نرجّعوا أزواج (كلمة الجملة، كلمة اللي انسمع)
function alignPairs(a: string[], b: string[]): [number, number][] {
  const n = a.length, m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs: [number, number][] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}
const lcs = (a: string[], b: string[]) => alignPairs(a, b).map(([i]) => i);

// ---- درجة النطق كلمة بكلمة ------------------------------------------------
// التشابه الحرفي بين كلمة الجملة والكلمة اللي انسمعت: 1 = نفس الكلمة، 0 = ما فيهاش حرف مشترك.
export type WordStatus = 'ok' | 'near' | 'wrong' | 'missing';
export type WordScore = { word: string; heard: string; sim: number; status: WordStatus };
export type Report = { score: number; words: WordScore[]; heardText: string; spoken: number; total: number; acoustic?: number };

const lev = (a: string, b: string): number => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = new Array(b.length + 1);
  let cur = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    const t = prev; prev = cur; cur = t;
  }
  return prev[b.length];
};

export const similarity = (a: string, b: string): number => {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  if (a === b) return 1;
  return Math.max(0, 1 - lev(a, b) / Math.max(a.length, b.length));
};

// نقارنوا كل كلمة في الجملة بالكلمة اللي طابقتها في التسجيل، ونحكموا على كل وحدة:
// سمعناها واضح (ok) · قريبة (near) · نطقها غالط (wrong) · ما سمعناهاش (missing).
export function pronunciationReport(target: string, transcript: string): Report {
  const tw = norm(target), hw = norm(transcript);
  const byTarget = new Map<number, number>();
  for (const [i, j] of alignPairs(tw, hw)) byTarget.set(i, j);
  let sum = 0, spoken = 0;
  const words: WordScore[] = tw.map((w, i) => {
    const j = byTarget.get(i);
    if (j === undefined) return { word: w, heard: '', sim: 0, status: 'missing' as WordStatus };
    const heard = hw[j];
    const sim = similarity(w, heard);
    sum += sim;
    spoken++;
    const status: WordStatus = sim >= 0.85 ? 'ok' : sim >= 0.6 ? 'near' : 'wrong';
    return { word: w, heard, sim, status };
  });
  const score = tw.length ? Math.round((sum / tw.length) * 100) : 0;
  return { score, words, heardText: hw.join(' '), spoken, total: tw.length };
}

// ترتيب كلمات الجملة من الأضعف: الثقة اللي رجّعها التعرّف على كل كلمة، والكلمات اللي ما انسمعتش بالمرة.
// هذا قياس وضوح للمستمع (فهمنا الكلمة ولا لا)، ماشي قياس دقة نطق الحروف.
export function weakWords(target: string, transcript: string, timings?: Heard[]): WeakWord[] {
  const tw = norm(target), hw = norm(transcript);
  const pairs = alignPairs(tw, hw);
  const byTarget = new Map<number, number>();
  for (const [i, j] of pairs) byTarget.set(i, j);
  const t: Heard[] = Array.isArray(timings) ? timings : [];
  const out: WeakWord[] = tw.map((w, i) => {
    const j = byTarget.get(i);
    if (j === undefined) {
      return { word: w, conf: 0, heard: false, known: true, start: 0, end: 0, label: 'ما سمعناهاش' };
    }
    let conf = -1, st = 0, en = 0;
    const same = t.filter((x) => String(x.word).toLowerCase() === hw[j]);
    const cand = same.length ? same[Math.min(j, same.length - 1)] : t[j];
    if (cand) { conf = cand.conf; st = cand.start; en = cand.end }
    // ما عندناش ثقة مسجّلة للكلمة: ما نخترعوش رقم — نقولوها محايدة ونطلّعوها من قائمة الضعف
    if (conf < 0) return { word: w, conf: 0.5, heard: true, known: false, start: st, end: en, label: 'سمعناها' };
    const label = conf >= 0.8 ? 'سمعناها واضح' : conf >= 0.45 ? 'سمعناها بالصعوبة' : 'ما سمعناهاش واضحة';
    return { word: w, conf, heard: true, known: true, start: st, end: en, label };
  });
  return out.sort((a, b) => a.conf - b.conf);
}

export function assessSpeech(target: string, transcript: string, durationMs: number, timings?: Heard[]): Take {
  const tw = norm(target), hw = norm(transcript);
  const hit = lcs(tw, hw);
  const accuracy = tw.length ? hit.length / tw.length : 0;
  const missed = tw.filter((_, i) => !hit.includes(i));
  const wps = durationMs > 0 ? tw.length / (durationMs / 1000) : 0;
  const pace: Take['pace'] = wps > 0 && wps < 1.2 ? 'slow' : wps > 4.5 ? 'fast' : 'ok';
  const paceApplies = tw.length >= 4;
  // درجة التشابه الحرفي هي الأساس: كلمة غالطة وحدة تخفّض الدرجة، ما نقولوش «واضح» على كلمة ما نطقهاش
  const report = pronunciationReport(target, transcript);
  const badWords = report.words.filter((w) => w.status === 'wrong' || w.status === 'missing').length;
  const level: Verdict = report.score >= 85 && accuracy >= 0.85 && badWords === 0 && (!paceApplies || pace === 'ok') ? 'clear'
    : report.score >= 55 || accuracy >= 0.6 ? 'almost' : 'again';
  // الحكم على «فهمنا كلماتك» ماشي على «نطقك صحيح»: التعرّف يقيس الوضوح للمستمع، ماشي دقة الصوت.
  const label = level === 'clear' ? 'فهمنا كلماتك' : level === 'almost' ? 'فهمنا أغلب كلماتك' : 'ما فهمناش كلماتك';
  let note = '';
  if (level === 'clear') note = 'سمعنا ' + Math.round(accuracy * 100) + '% من كلمات الجملة — أي واحد يفهمك لما تقولها هكي.';
  else if (missed.length) note = 'الكلمات هذي ما فهمناهاش: ' + missed.slice(0, 6).join(' · ');
  else note = 'السرعة مش مناسبة — قولها بسرعة طبيعية.';
  if (paceApplies && pace === 'slow' && level !== 'clear') note = note + ' (بطيء شوية)';
  if (paceApplies && pace === 'fast' && level !== 'clear') note = note + ' (سريع شوية)';
  const weak = weakWords(target, transcript, timings)
    .filter((w) => !w.heard || (w.known && w.conf < 0.8))
    .slice(0, 6);
  if (weak.length && level !== 'clear') {
    const hard = weak.filter((w) => w.heard && w.conf >= 0.45).map((w) => w.word);
    if (hard.length) note = note + ' سمعنا بالصعوبة: ' + hard.slice(0, 4).join(' · ');
  }
  return {
    method: 'speech', source: 'browser', level, label, accuracy, missed, pace, note, weak,
    heard: hw.join(' '), report,
  };
}

// نخلطوا النص (شنو قال) مع الصوت (كيفاش قال): النص وحدو يطبّع النطق الغالط،
// فالتشابه مع التسجيل الأصلي هو اللي يخفّض الدرجة كي الصوت ما يطابقش.
export function applyAcoustic(t: Take, acoustic: number): Take {
  const textScore = t.report ? t.report.score : Math.round(t.accuracy * 100);
  let score = Math.round(0.5 * textScore + 0.5 * acoustic);
  if (acoustic < 75) score = Math.min(score, 85);
  if (acoustic < 60) score = Math.min(score, 65);
  if (acoustic < 45) score = Math.min(score, 50);
  t.acoustic = acoustic;
  if (t.report) { t.report.score = score; t.report.acoustic = acoustic; }
  if (score < 60 && t.level === 'clear') t.level = 'almost';
  if (score < 40) t.level = 'again';
  t.label = t.level === 'clear' ? 'فهمنا كلماتك' : t.level === 'almost' ? 'فهمنا أغلب كلماتك' : 'ما فهمناش كلماتك';
  if (acoustic < 50) {
    const tip = 'الصوت ما طابقش الأصل — اسمع الأصل وعاود كلمة كلمة.';
    t.note = t.note ? t.note + ' ' + tip : tip;
  }
  return t;
}

// رأي ثاني من Vosk: أقسى من Whisper على الأزواج المتقاربة (ladder/letter).
// كلمة مختلفة بوضوح = خصم قوي؛ مطابقة = تعزيز بسيط بلا ما يعدّي سقف التشابه الصوتي.
export function applyVosk(t: Take, target: string, voskText: string): Take {
  const heard = String(voskText || '').trim();
  if (!heard) return t;
  const vr = pronunciationReport(target, heard);
  const tw = norm(target).length;
  const bad = vr.words.filter((w) => w.status === 'wrong' || w.status === 'missing');
  t.vosk = heard;
  if (bad.length) {
    if (t.report) {
      for (const b of bad) {
        const w = t.report.words.find((x) => x.word === b.word);
        if (w) { w.status = 'wrong'; w.heard = b.heard || w.heard; w.sim = Math.min(w.sim, b.sim); }
      }
      // كلمة وحدة غالطة = الدرجة تحت ٦٠ مهما كان Whisper طبّع
      const cap = tw <= 1 ? 45 : bad.length >= 2 ? 50 : 58;
      t.report.score = Math.min(t.report.score, cap);
    }
    t.note = (t.note ? t.note + ' ' : '') + 'التدقيق الأدق سمع «' + heard + '» — المفروض «' + target + '».';
  } else if (t.report) {
    const bump = Math.min(100, t.report.score + 4);
    const ceiling = t.acoustic != null ? Math.max(t.report.score, Math.min(bump, t.acoustic + 8)) : bump;
    t.report.score = Math.max(t.report.score, Math.min(bump, ceiling));
  }
  const score = t.report ? t.report.score : Math.round(t.accuracy * 100);
  t.level = score >= 85 ? 'clear' : score >= 55 ? 'almost' : 'again';
  t.label = t.level === 'clear' ? 'فهمنا كلماتك' : t.level === 'almost' ? 'فهمنا أغلب كلماتك' : 'ما فهمناش كلماتك';
  return t;
}

// كي ما يكونش فمّا تعرّف على الكلام: نقيسو المدة والصوت برك، ونقولوا صراحة إن التقييم تقريبي
export async function assessSignal(blob: Blob, target: string, noteOverride?: string): Promise<Take> {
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
    return { method: 'signal', source: 'signal', level: 'again', label: 'ما سمعناش صوت', accuracy: 0, missed: [], pace: 'ok',
      note: 'التسجيل فاضي — تأكد المايك قريب منك وجرّب مرة ثانية.' };
  }
  // المدة والصوت ما يكفيوش باش نحكموا على النطق: نقولوها صراحة بدل ما نخمّنو.
  return {
    method: 'signal', source: 'signal', level: 'unknown', label: 'ما قدرناش نسمعوا كلماتك', accuracy: 0, missed: [], pace: 'ok',
    note: noteOverride || ('المتصفح هذا ما فيهش تعرّف على الكلام، فما سمعناش الكلمات. سجّلنا صوتك (' + dur.toFixed(1) + ' ثانية) وتقدر تسمعه وتقارنه بالأصل — بس ما نقولوش «واضحة» ولا «نعاودو» على حاجة ما فهمناهاش.'),
  };
}

// كتابة النطق بالحروف العربية — الصوت ماشي الحروف
const EXC: Record<string,string> = {
  is:'إز', his:'هز', has:'هَز', have:'هَڤ', was:'وُز', were:'وِر',
  are:'آر', am:'آم', the:'ذَ', this:'ذِس', that:'ذات', these:'ذيز',
  those:'ذوز', they:'ذَي', their:'ذير', there:'ذير', then:'ذِن', than:'ذَن',
  them:'ذِم', with:'وِذ', of:'أُڤ', off:'أُف', one:'وَن', two:'تو',
  do:'دو', does:'دَز', done:'دَن', said:'سِد', says:'سِز', who:'هو',
  what:'وات', where:'وير', when:'وِن', why:'واي', how:'هاو', which:'وِچ',
  know:'نو', knew:'نيو', knife:'نايف', write:'رايت', right:'رايت', night:'نايت',
  light:'لايت', might:'مايت', fight:'فايت', talk:'تاك', walk:'واك', half:'هاف',
  could:'كود', would:'وود', should:'شود', friend:'فرِند', people:'پيپَل', water:'واتَر',
  woman:'وومَن', women:'ويمِن', man:'مان', men:'مِن', child:'چايلد', children:'چِلدَرَن',
  school:'سكوول', book:'بوك', look:'لوك', good:'گود', food:'فوود', blood:'بلَد',
  bread:'برِد', head:'هِد', read:'ريد', great:'گرَيت', break:'برَيك', heart:'هارت',
  love:'لَڤ', live:'لِڤ', give:'گِڤ', come:'كَم', some:'سَم', gone:'گون',
  son:'سَن', won:'وَن', month:'مَنث', money:'مَني', many:'مِني', any:'إني',
  very:'ڤيري', only:'ونلي', once:'وَنس', again:'أگِن', because:'بِكوز', beautiful:'بيوتِفُل',
  business:'بِزنس', busy:'بِزي', buy:'باي', by:'باي', city:'سِتي', circle:'سِركَل',
  laugh:'لاف', cough:'كوف', enough:'إنَف', though:'ذو', through:'ثرو', thought:'ثوت',
  english:'إنگلِش', language:'لانگويچ', teacher:'تيتشر', letter:'ليتر', got:'گات', brothers:'برَذَرز',
  sisters:'سِسْتَرز', brother:'برَذَر', sister:'سِستَر', mother:'مَذَر', father:'فاذَر', family:'فامِلي',
  name:'نِيم', make:'مِيك', take:'تِيك', time:'تايم', life:'لايف', wife:'وايف',
  like:'لايك', my:'ماي', try:'تراي', say:'سَي', day:'دَي', way:'وَي',
  play:'بلَي', please:'پليز', learn:'لِرن', word:'وِرد', work:'وِرك', world:'وِرلد',
  first:'فِرست', girl:'گِرل', turn:'تِرن', hello:'هَلو', hi:'هاي', yes:'يِس',
  no:'نو', ok:'أوكَي', okay:'أوكَي', different:'دِفرِنت', tomorrow:'تومورو', information:'إنفورمَيشن',
  evening:'إڤنِنگ', answer:'آنسَر', question:'كوِسچِن', together:'توگِذَر', yesterday:'يِستَردَي', important:'إمپورتِنت',
  student:'ستيودِنت', coffee:'كوفي', window:'وِندو', kitchen:'كِچِن', alphabet:'آلفَبِت', vowel:'ڤاول',
  consonant:'كونسِنَنت', morning:'مورنِنگ', market:'ماركِت', hospital:'هوسپِتَل', restaurant:'رِسترانت',
};


const AR_VOW = 'aeiou';
const AR_MAP: [RegExp, string][] = [
  [/tch/g,'CH'],[/ch/g,'CH'],[/sh/g,'SH'],[/ph/g,'F'],[/wh/g,'W'],[/ck/g,'K'],[/qu/g,'KW'],
  [/th/g,'TH'],[/ng/g,'NG'],[/oo/g,'UW'],[/ee/g,'IY'],[/ea/g,'IY'],[/ai/g,'AY'],[/ay/g,'AY'],
  [/oi/g,'OY'],[/oy/g,'OY'],[/ou/g,'AW'],[/ow/g,'AW'],[/oa/g,'OW'],[/au/g,'AO'],[/aw/g,'AO'],
  [/ie/g,'AY'],[/ei/g,'AY'],[/igh/g,'AY'],[/ar/g,'AAR'],[/or/g,'AOR'],[/er/g,'ER'],[/ir/g,'ER'],[/ur/g,'ER'],
  [/a/g,'A'],[/b/g,'B'],[/c/g,'K'],[/d/g,'D'],[/e/g,'E'],[/f/g,'F'],[/g/g,'G'],[/h/g,'H'],
  [/i/g,'I'],[/j/g,'J'],[/k/g,'K'],[/l/g,'L'],[/m/g,'M'],[/n/g,'N'],[/o/g,'O'],[/p/g,'P'],
  [/r/g,'R'],[/s/g,'S'],[/t/g,'T'],[/u/g,'U'],[/v/g,'V'],[/w/g,'W'],[/x/g,'KS'],[/y/g,'Y'],[/z/g,'Z'],
];
const AR_PH: Record<string,string> = {
  CH:'چ',SH:'ش',TH:'ث',PH:'ف',NG:'نگ',K:'ك',W:'و',KS:'كس',
  AY:'اي',IY:'ي',UW:'و',OY:'وي',AW:'او',OW:'و',AO:'و',
  AAR:'ار',AOR:'ور',ER:'ر',
  A:'ا',B:'ب',D:'د',E:'ِ',F:'ف',G:'گ',H:'ه',I:'ِ',J:'ج',L:'ل',M:'م',N:'ن',O:'و',P:'پ',R:'ر',S:'س',T:'ت',U:'ا',V:'ڤ',Y:'ي',Z:'ز',
};
// النطق بالعربي: نكتب الصوت ماشي الحروف. ڤ = v، گ = g، پ = p، چ = ch، ذ = th المجهورة، ث = th المهموسة
export function arSpell(w: string): string {
  const word = w.toLowerCase().replace(/[^a-z']/g, '');
  if (!word) return '';
  if (EXC[word]) return EXC[word];
  let s = word;
  s = s.replace(/^kn/, 'n').replace(/^wr/, 'r').replace(/^ps/, 's').replace(/^gn/, 'n');
  s = s.replace(/mb$/, 'm').replace(/mn$/, 'm');
  s = s.replace(/gh/g, '');
  for (const [re, ph] of AR_MAP) s = s.replace(re, ph);
  s = s.replace(/AYE$/, 'AY').replace(/IYE$/, 'AY').replace(/IE$/, 'AY').replace(/AE$/, 'AY').replace(/OE$/, 'OW').replace(/UE$/, 'UW');
  s = s.replace(/E$/, '');
  let out = s.replace(/CH|SH|TH|PH|NG|KS|AY|IY|UW|OY|AW|OW|AO|AAR|AOR|ER|[A-Z]/g, (m) => AR_PH[m] || '');
  out = out.replace(/^ث(?=[اِ])/, 'ذ');
  out = out.replace(/س(?=[اِوي])/g, (m, off: number, str: string) => (/[اِوي]/.test(str[off - 1] || '') ? 'ز' : 'س'));
  out = out.replace(/س$/, 'ز');
  out = out.replace(/^[ِْ]+/, '');
  if (!out || out.length < 2) return '';
  return out;
}
