// «تحدي اللهجة» — مقطع تقراه بصوت عالي، والموقع يقيس الوقت والدقة.
// المقاطع: كل مقطع ٢-٣ جمل متتالية من نفس المستوى في مسار الجمل (نص الكورس نفسه، ما نألّفش)،
// مجموعها ٣ سطور على الأقل. والتويسترز مجموعة مستقلة في الآخر.
import {templateLevels} from './templates';

export type TongueItem = { id: string; kind: 'course' | 'twister'; en: string; ar: string; tag: string; level: string };

// تصحيحات ليبي: «ماي» مش «ماء/ما»، «مش» مش «ماشي»، وبلا كلمات مصرية/تونسية.
// النص الأصلي في templates.ts ما نلمسوهش (يخدم مسار الجمل) — نصلّحوا هنا على المقطع.
const AR_FIX: [string, string][] = [
  ['ما، لو سمحت', 'ماي، لو سمحت'],
  ['إيه، لو سمحت', 'اي، لو سمحت'],
  ['أنا عيّان', 'أنا تعبان'],
  ['نحتاج دكتور', 'نبي دكتور'],
  ['باي.', 'في أمان الله.'],
  ['فرصة سعيدة', 'تشرّفنا'],
  ['عندي أخوين', 'عندي زوز خوت'],
  ['عندكم ما؟', 'عندكم ماي؟'],
  ['قدّاش يفتح؟', 'وقتاش يفتح؟'],
  ['كنت نلعب كورة (زمان)', 'كنت نلعب كورة'],
  ['نكلّم على الشغل', 'نكلّم بخصوص الشغل'],
  ['ماشي متأكد من هذا', 'مش متأكد من هذا'],
  ['ماشي هذا اللي طلبته', 'مش هذا اللي طلبته'],
  ['المسألة ماشي بالساهل هذا', 'المسألة مش بالساهل هكي'],
  ['ماشي مقتنع', 'مش مقتنع'],
  ['نقدّر لو تبعثها اليوم', 'نقدّر لو توصلها اليوم'],
  ['تجد التقرير مرفق', 'التقرير مرفق مع هذا'],
  ['ماشي في يدي نوعد بهذا', 'ما نقدرش نوعدك بهذا'],
  ['ماشي إني ما نبيش', 'مش إني ما نبيش'],
  ['أأمن', 'أضمن'],
  ['فيه حجّة للانتظار شهور', 'فيه سبب يخلينا نستنّوا شهور'],
  ['كيفاش نشوفها', 'من وجهة نظري'],
  ['ماشي مجبورين نقبلوا', 'مش مجبورين نقبلوا'],
  ['ماشي من عوايدي', 'مش من عوايدي'],
  ['شكراً. سمحني. لو سمحت. اسمي', 'شكراً. سمحني. عن إذنك. اسمي'],
  ['نحتاج نشوف دكتور اليوم', 'لازم نشوف دكتور اليوم'],
  ['هذا خط أحمر بالنسبالنا', 'هذا خط أحمر بالنسبة لينا'],
  ['نفضّل نستنى على ما نخاطر', 'نفضّل نستنى ولا نخاطر'],
  ['خلّينا نخلّيوها هكي', 'خلّيها هكي'],
  ['ماشي ', 'مش '],
];
const fixAr = (t: string) => AR_FIX.reduce((acc, [a, b]) => acc.split(a).join(b), t);

const wordsOf = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
// ثلاثة سطور على شاشة 390px ≈ ٢٠ كلمة. نجمّعوا لين نوصلوها.
const MIN_WORDS = 20;

const passages: TongueItem[] = templateLevels.flatMap((lv) => {
  const ls = lv.lessons.filter((l) => l.sentence && l.sentence.trim());
  const out: TongueItem[] = [];
  let i = 0;
  while (i < ls.length) {
    const take: typeof ls = [];
    let w = 0;
    while (i < ls.length && take.length < 10 && (w < MIN_WORDS || take.length < 2)) {
      take.push(ls[i]); w += wordsOf(ls[i].sentence); i++;
    }
    out.push({
      id: 'p-' + lv.id + '-' + (out.length + 1),
      kind: 'course',
      en: take.map((x) => x.sentence).join(' '),
      ar: fixAr(take.map((x) => x.ar).join(' ')),
      tag: take.slice(0, 2).map((x) => x.title).join(' · ') + (take.length > 2 ? ' +' + (take.length - 2) : ''),
      level: lv.id,
    });
  }
  return out;
});

export const twisters: TongueItem[] = [
  { id: 't-01', kind: 'twister', level: 'A1', en: 'I scream, you scream, we all scream for ice cream on a hot day.', ar: 'أنا نصرّخ، انت تصرّخ، وكلنا نصرّخو على المثلجات في يوم حار.', tag: 'scream / ice cream' },
  { id: 't-02', kind: 'twister', level: 'A1', en: 'If a dog chews shoes, whose shoes does he choose?', ar: 'لو الكلب يقضم صباط، صباط منو يختار؟', tag: 'sh / ch' },
  { id: 't-03', kind: 'twister', level: 'A1', en: 'Fuzzy Wuzzy was a bear, Fuzzy Wuzzy had no hair.', ar: 'فازي وازي كان دب، وفازي وازي ما كانش عندو شعر.', tag: 'z و f' },
  { id: 't-04', kind: 'twister', level: 'A1', en: 'Black background, brown background, black background, brown background.', ar: 'خلفية كحلة، خلفية بنية، خلفية كحلة، خلفية بنية.', tag: 'bl و br' },
  { id: 't-05', kind: 'twister', level: 'A2', en: 'She sells sea shells by the sea shore and the shells she sells are sea shells.', ar: 'تبيع أصداف بحرية على شط البحر، والأصداف اللي تبيعها أصداف بحرية.', tag: 's و sh' },
  { id: 't-06', kind: 'twister', level: 'A2', en: 'Peter Piper picked a peck of pickled peppers, a peck of pickled peppers Peter Piper picked.', ar: 'بيتر بايبر خذا كيل فلفل مخلّل، وكيل الفلفل المخلّل هذا خذاه بيتر بايبر.', tag: 'صوت p' },
  { id: 't-07', kind: 'twister', level: 'A2', en: 'How much wood would a woodchuck chuck if a woodchuck could chuck wood?', ar: 'قدّاش من خشب يرمي حيوان الخشب لو كان يقدر يرمي خشب؟', tag: 'w و ch' },
  { id: 't-08', kind: 'twister', level: 'A2', en: 'Red lorry, yellow lorry, red lorry, yellow lorry, red lorry, yellow lorry.', ar: 'شاحنة حمرا، شاحنة صفرا، شاحنة حمرا، شاحنة صفرا، شاحنة حمرا، شاحنة صفرا.', tag: 'r و l' },
  { id: 't-09', kind: 'twister', level: 'A2', en: 'A big black bug bit a big black bear and made the big black bear bleed.', ar: 'حشرة سودا كبيرة عضّت دب أسود كبير وخلّت الدم يسيّل منّه.', tag: 'b و bl' },
  { id: 't-10', kind: 'twister', level: 'A2', en: 'Fresh fried fish, fish fresh fried, fried fish fresh, fish fried fresh.', ar: 'حوت مقلي طازج، حوت طازج مقلي، حوت مقلي طازج، حوت طازج مقلي.', tag: 'f و sh' },
  { id: 't-11', kind: 'twister', level: 'A2', en: 'Betty Botter bought some butter, but she said the butter is bitter.', ar: 'بيتي بوتر شارت زبدة، بس قالت الزبدة مرّة.', tag: 'b و tt' },
  { id: 't-12', kind: 'twister', level: 'A2', en: 'Swan swam over the sea, swim swan swim, swan swam back again.', ar: 'بجعة عامت فوق البحر، عامي يا بجعة عامي، والبجعة رجعت عامت من جديد.', tag: 'sw' },
  { id: 't-13', kind: 'twister', level: 'A2', en: 'Sixty-six sick chicks sat silently in six slick silk sacks.', ar: 'ستة وستين كتكوت مريض قعدوا ساكتين في ستة أكياس حرير ناعمة.', tag: 's clusters' },
  { id: 't-14', kind: 'twister', level: 'A2', en: 'Nine nice night nurses nursing nicely through the night.', ar: 'تسعة ممرضين طيّبين يمرّضوا بهدوء طول الليل.', tag: 'n' },
  { id: 't-15', kind: 'twister', level: 'A2', en: 'The blue bluebird blinks brightly beside the blooming bluebells.', ar: 'العصفور الأزرق يرمش لامع جنب زهور الجرس الزرقا.', tag: 'bl و br' },
  { id: 't-16', kind: 'twister', level: 'A2', en: 'Twelve twins twirled twelve twigs twice in the twilight.', ar: 'اثنا عشر توأم لفّوا اثنا عشر غصن مرتين في الغروب.', tag: 'tw' },
  { id: 't-17', kind: 'twister', level: 'A2', en: 'Irish wristwatch, Swiss wristwatch, Irish wristwatch, Swiss wristwatch.', ar: 'ساعة معصم إيرلندية، ساعة معصم سويسرية، ساعة معصم إيرلندية، ساعة معصم سويسرية.', tag: 'wrist' },
  { id: 't-18', kind: 'twister', level: 'B1', en: 'Six slick slim sycamore saplings stood still in the strong storm.', ar: 'ست شتلات دلب ناعمة ورقيقة وقفت ساكنة في العاصفة القوية.', tag: 's clusters' },
  { id: 't-19', kind: 'twister', level: 'B1', en: 'The thirty-three thieves thought that they thrilled the throne throughout Thursday.', ar: 'الثلاثة والثلاثين حرامي ظنّوا إنهم هزّوا العرش طول نهار الخميس.', tag: 'th' },
  { id: 't-20', kind: 'twister', level: 'B1', en: 'Eleven benevolent elephants eagerly ate eight enormous elegant eggplants.', ar: 'أحد عشر فيل طيّب أكلوا بلهفة ثمانية باذنجان كبير وأنيق.', tag: 'e و l' },
  { id: 't-21', kind: 'twister', level: 'B1', en: 'Which witch switched the Swiss wristwatch with a quick twist of her wrist?', ar: 'أي ساحرة بدّلت الساعة السويسرية بلفّة سريعة من معصمها؟', tag: 'which / witch' },
  { id: 't-22', kind: 'twister', level: 'B1', en: 'A tutor who tooted the flute tried to tutor two tooters to toot.', ar: 'أستاذ كان ينفخ في الفلوت وحاول يعلّم اثنين ينفخوا في الفلوت.', tag: 't' },
  { id: 't-23', kind: 'twister', level: 'B1', en: 'Round and round the rugged rock the ragged rascal ran.', ar: 'حول وحول الصخرة الخشنة جرى الوغد الممزّق.', tag: 'r' },
  { id: 't-24', kind: 'twister', level: 'B1', en: 'Please pay promptly for the plump purple plums placed on the plate.', ar: 'ادفع بسرعة على البرقوق البنفسجي الممتلئ اللي في الطبق.', tag: 'p و pl' },
  { id: 't-25', kind: 'twister', level: 'B1', en: 'Yellow butter, purple jelly, red jam, black bread: spread it thicker, say it quicker.', ar: 'زبدة صفرا، جيلي بنفسجي، مربى أحمر، خبز أسود: افرشها أخنّ وقولها أسرع.', tag: 'b و j' },
  { id: 't-26', kind: 'twister', level: 'B2', en: 'Lesser leather never weathered wetter weather better than the leather on the wether.', ar: 'الجلد الأرخص عمره ما تحمّل جو مبلول أكثر من جلد الخروف.', tag: 'th و w' },
  { id: 't-27', kind: 'twister', level: 'B2', en: 'Truly rural, the rural jury truly ruled on the rural road.', ar: 'ريفية بجد: هيئة المحلفين الريفية حكمت فعلاً على الطريق الريفي.', tag: 'rural' },
  { id: 't-28', kind: 'twister', level: 'B2', en: 'A pleasant place to place a plaice is a place where a plaice is pleased to be placed.', ar: 'المكان الحلو اللي تحط فيه سمكة موسى هو مكان السمكة ترتاح فيه.', tag: 'place / plaice' },
  { id: 't-29', kind: 'twister', level: 'C1', en: 'The sixth sheikhs sixth sheep is sick and the sixth sheeps sixth sheikh is sick too.', ar: 'خروف الشيخ السادس مريض، وشيخ الخروف السادس مريض هو الثاني.', tag: 'th و sh' },
  { id: 't-30', kind: 'twister', level: 'C1', en: 'She stood on the balcony inexplicably mimicking him hiccuping and amicably welcoming him in.', ar: 'وقفت في البلكونة تقلّد فيه وهو يحزق وترحّب بيه بكل ود.', tag: 'ing endings' },
];

export type TongueGroup = { key: string; label: string; items: TongueItem[] };

export const tongueGroups: TongueGroup[] = [
  ...templateLevels
    .map((lv) => ({ key: lv.id, label: 'مستوى ' + lv.id, items: passages.filter((p) => p.level === lv.id) }))
    .filter((g) => g.items.length > 0),
  { key: 'twisters', label: 'تويسترز', items: twisters },
];

export const tongueItems: TongueItem[] = tongueGroups.flatMap((g) => g.items);
export const tongueStart = 0;

// أحسن رقم لكل مقطع: أحسن وقت (الأقل) وأحسن دقة (الأعلى) — نفس منطق الدمج في sync.ts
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
