// «تحدي اللسان» — جمل قصيرة تقراها بصوت عالي، والموقع يقيس الوقت والدقة.
// نص الجمل من الكورس نفسه (templates.ts) — ما نألّفش. والتويسترز مكتوبة إنجليزي صحيح
// ومعاها ترجمة ليبية، ومش موجودة في الكورس.
import {templateLevels} from './templates';

export type TongueItem = { id: string; kind: 'course' | 'twister'; en: string; ar: string; tag: string };

const wordsOf = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
// «Hello!» مش تحدي: ناخذوا بس جمل الكورس اللي فيها ٤ كلمات وأكثر
const course: TongueItem[] = templateLevels.flatMap((lv) =>
  lv.lessons
    .filter((l) => wordsOf(l.sentence) >= 4)
    .map((l) => ({ id: 'c-' + l.id, kind: 'course' as const, en: l.sentence, ar: l.ar, tag: lv.id + ' · ' + l.title })),
);

export const twisters: TongueItem[] = [
  { id: 't-01', kind: 'twister', en: 'She sells sea shells by the sea shore and the shells she sells are sea shells.', ar: 'تبيع أصداف بحرية على شط البحر، والأصداف اللي تبيعها أصداف بحرية.', tag: 'تويستر · أصوات s و sh' },
  { id: 't-02', kind: 'twister', en: 'Peter Piper picked a peck of pickled peppers, a peck of pickled peppers Peter Piper picked.', ar: 'بيتر بايبر خذا كيل فلفل مخلّل، وكيل الفلفل المخلّل هذا خذاه بيتر بايبر.', tag: 'تويستر · صوت p' },
  { id: 't-03', kind: 'twister', en: 'How much wood would a woodchuck chuck if a woodchuck could chuck wood?', ar: 'قدّاش من خشب يرمي حيوان الخشب لو كان يقدر يرمي خشب؟', tag: 'تويستر · w و ch' },
  { id: 't-04', kind: 'twister', en: 'Red lorry, yellow lorry, red lorry, yellow lorry, red lorry, yellow lorry.', ar: 'شاحنة حمرا، شاحنة صفرا، شاحنة حمرا، شاحنة صفرا، شاحنة حمرا، شاحنة صفرا.', tag: 'تويستر · r و l' },
  { id: 't-05', kind: 'twister', en: 'I scream, you scream, we all scream for ice cream on a hot day.', ar: 'أنا نصرّخ، انت تصرّخ، وكلنا نصرّخو على المثلجات في يوم حار.', tag: 'تويستر · scream / ice cream' },
  { id: 't-06', kind: 'twister', en: 'A big black bug bit a big black bear and made the big black bear bleed.', ar: 'حشرة سودا كبيرة عضّت دب أسود كبير وخلّت الدم يسيّل منّه.', tag: 'تويستر · b و bl' },
  { id: 't-07', kind: 'twister', en: 'Six slick slim sycamore saplings stood still in the strong storm.', ar: 'ست شتلات دلب ناعمة ورقيقة وقفت ساكنة في العاصفة القوية.', tag: 'تويستر · s clusters' },
  { id: 't-08', kind: 'twister', en: 'The thirty-three thieves thought that they thrilled the throne throughout Thursday.', ar: 'الثلاثة والثلاثين حرامي خمّنوا إنهم هزّوا العرش طول نهار الخميس.', tag: 'تويستر · th' },
  { id: 't-09', kind: 'twister', en: 'Fresh fried fish, fish fresh fried, fried fish fresh, fish fried fresh.', ar: 'حوت مقلي طازج، حوت طازج مقلي، حوت مقلي طازج، حوت مقلي طازج.', tag: 'تويستر · f و sh' },
  { id: 't-10', kind: 'twister', en: 'Eleven benevolent elephants eagerly ate eight enormous elegant eggplants.', ar: 'أحد عشر فيل طيّب أكلوا بلهفة ثمانية باذنجان كبير وأنيق.', tag: 'تويستر · e و l' },
];

export const tongueItems: TongueItem[] = [...course, ...twisters];
// البداية على تويستر (التحدي الحقيقي)، وجمل الكورس موجودة في نفس القائمة
export const tongueStart = Math.max(0, tongueItems.findIndex((x) => x.kind === 'twister'));

export const tongueById = (id: string) => tongueItems.find((x) => x.id === id) || tongueItems[0];

// أحسن رقم لكل جملة: أحسن وقت (الأقل) وأحسن دقة (الأعلى) — نفس منطق الدمج في sync.ts
export type TongueBest = { t: number; a: number };
export type TongueBook = Record<string, TongueBest>;
const KEY = 'kalimni:v1:tongue';
export function readTongue(): TongueBook {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
export function writeTongue(b: TongueBook) {
  try { localStorage.setItem(KEY, JSON.stringify(b)); } catch {}
}
// أحسن وقت ما يتحسبش على محاولة مقطوعة: لازم الدقة 70% على الأقل
export const TONGUE_MIN_ACC = 70;
export function saveTongueRun(id: string, secs: number, acc: number) {
  const all = readTongue();
  const cur = all[id] || { t: 0, a: 0 };
  const next: TongueBest = { t: cur.t, a: cur.a };
  const faster = acc >= TONGUE_MIN_ACC && (!cur.t || secs < cur.t);
  const sharper = acc > cur.a;
  if (faster) next.t = Math.round(secs * 100) / 100;
  if (sharper) next.a = acc;
  all[id] = next;
  writeTongue(all);
  return { best: next, faster, sharper };
}
