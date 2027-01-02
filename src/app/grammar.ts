// فحص بسيط للقواعد بلا سيرفر وبلا فلوس: يتحقق من شكل الكلمة في فراغ القالب،
// ومن جواب المتعلم في السؤال المفتوح، ويرجّع الجملة الصحّ.
const IRREG: Record<string, string> = {
  man: 'men', woman: 'women', child: 'children', person: 'people', foot: 'feet',
  tooth: 'teeth', mouse: 'mice', goose: 'geese', wife: 'wives', knife: 'knives',
  leaf: 'leaves', life: 'lives', half: 'halves', shelf: 'shelves', thief: 'thieves',
  sheep: 'sheep', fish: 'fish', money: 'money', information: 'information',
  homework: 'homework', news: 'news', family: 'families', city: 'cities',
  country: 'countries', story: 'stories', baby: 'babies', party: 'parties',
};
const UNCOUNTABLE = new Set(['money', 'information', 'homework', 'news', 'water', 'bread', 'rice', 'milk', 'tea', 'coffee', 'time', 'work', 'advice', 'furniture', 'traffic', 'weather', 'music', 'food']);

export function isPlural(word: string): boolean {
  const w = word.toLowerCase();
  if (UNCOUNTABLE.has(w)) return false;
  if (Object.values(IRREG).includes(w)) return true;
  if (IRREG[w]) return false;
  if (/(ss|us|is)$/.test(w)) return false;
  return /s$/.test(w);
}
export function toPlural(word: string): string {
  const w = word.toLowerCase();
  if (IRREG[w]) return IRREG[w];
  if (UNCOUNTABLE.has(w)) return word;
  if (/(s|x|z|ch|sh)$/.test(w)) return word + 'es';
  if (/[^aeiou]y$/.test(w)) return word.slice(0, -1) + 'ies';
  return word + 's';
}
export function toSingular(word: string): string {
  const w = word.toLowerCase();
  const rev: Record<string, string> = {};
  Object.keys(IRREG).forEach((k) => { rev[IRREG[k]] = k });
  if (rev[w]) return rev[w];
  if (/ies$/.test(w)) return word.slice(0, -3) + 'y';
  if (/(ses|xes|zes|ches|shes)$/.test(w)) return word.slice(0, -2);
  if (/s$/.test(w) && !/ss$/.test(w)) return word.slice(0, -1);
  return word;
}
export function articleFor(word: string): 'a' | 'an' {
  return /^[aeiou]/i.test(word.trim()) ? 'an' : 'a';
}

export type SlotCheck = { ok: boolean; corrected: string; note: string };

/**
 * يفحص الكلمة اللي كتبها المتعلم في فراغ القالب:
 * المفرد/الجمع حسب الكلمة الأصلية في القالب، وأداة التعريف قبل الفراغ،
 * والكلمة لازم تكون كلمة إنجليزية حقيقية.
 */
export function checkSlot(template: string, originalWord: string, typed: string, isRealWord?: (w: string) => boolean): SlotCheck {
  const typedClean = typed.trim().replace(/[^A-Za-z'\- ]/g, '');
  const first = typedClean.split(/\s+/)[0] || '';
  if (!first) return { ok: false, corrected: template, note: 'اكتب كلمة إنجليزية.' };
  const looksProper = /^[A-Z]/.test(first);
  const real = looksProper ? true : (isRealWord ? isRealWord(first) : true);
  const wantPlural = isPlural(originalWord);
  const gotPlural = isPlural(first);
  let word = first;
  let note = '';
  if (!real) return { ok: false, corrected: template, note: '«' + first + '» ما كانتش كلمة إنجليزية واضحة — جرّب كلمة تعرفها.' };
  if (wantPlural && !gotPlural) {
    word = toPlural(first);
    note = 'الفراغ لازم كلمة جمع، فولّت «' + word + '».';
  } else if (!wantPlural && gotPlural) {
    word = toSingular(first);
    note = 'الفراغ لازم كلمة مفرد، فولّت «' + word + '».';
  }
  // أداة التعريف قبل الفراغ (a / an)
  let sentence = template.replace(/___+/, word);
  const before = sentence.slice(0, sentence.indexOf(word)).trim().split(/\s+/).pop() || '';
  if (/^(a|an)$/i.test(before)) {
    const want = articleFor(word);
    if (before.toLowerCase() !== want) {
      sentence = sentence.replace(new RegExp('\\b' + before + '\\s+' + word + '\\b'), want + ' ' + word);
      note = (note ? note + ' ' : '') + 'الصح «' + want + ' ' + word + '».';
    }
  }
  const ok = word.toLowerCase() === first.toLowerCase() && sentence === template.replace(/___+/, first);
  return { ok, corrected: sentence, note: ok ? '' : note };
}

export type AnswerCheck = { ok: boolean; problems: string[]; hint: string };

/**
 * يفحص جواب المتعلم في السؤال المفتوح: عدد الجمل، بداية بحرف كبير،
 * تركيب الدرس (كلمات مفتاحية من قوالبه)، وأخطاء شائعة في التطابق.
 */
export function checkOpenAnswer(text: string, patternHints: string[]): AnswerCheck {
  const t = text.trim();
  const problems: string[] = [];
  if (t.length < 12) problems.push('الجواب قصير — اكتب جملتين كاملتين على الأقل.');
  const sentences = t.split(/[.!?]+/).map((x) => x.trim()).filter(Boolean);
  if (sentences.length < 2) problems.push('اكتب جملتين على الأقل، مش جملة وحدة.');
  if (sentences.some((s) => /^[a-z]/.test(s))) problems.push('ابدا كل جملة بحرف كبير.');
  if (!/[.!?]$/.test(t)) problems.push('كمّل الجملة بنقطة.');
  if (/\b(i|we|they|you)\s+has\b/i.test(t)) problems.push('مع I/we/they/you نستعملوا have مش has.');
  if (/\b(he|she|it)\s+have\b/i.test(t)) problems.push('مع he/she/it نستعملوا has مش have.');
  if (/\b(he|she|it)\s+don't\b/i.test(t)) problems.push('مع he/she/it نستعملوا doesn\'t.');
  if (/\bi\s+(is|are)\b/i.test(t)) problems.push('مع I نستعملوا am.');
  if (/\ba\s+[aeiou]/i.test(t)) problems.push('قبل الحرف المتحرك نكتب «an» مش «a».');
  const low = t.toLowerCase();
  const hints = patternHints.map((h) => h.toLowerCase()).filter(Boolean);
  const AUX = ['have', 'has', 'had', 'did', 'do', 'does', 'was', 'were', 'will', 'would', 'can', 'could', 'should', 'am', 'is', 'are'];
  const usesStructure = hints.length === 0 || hints.some((h) => {
    const words = h.replace(/[^a-z\s']/g, ' ').trim().split(/\s+/).filter(Boolean);
    const first = words[0] || '';
    if (AUX.includes(first)) return low.includes(first + ' ') || low.includes(' ' + first);
    const core = words.slice(0, 3).join(' ');
    return core && low.includes(core);
  });
  if (!usesStructure) problems.push('جرّب تستعمل تركيب الدرس في جوابك: ' + patternHints[0]);
  return { ok: problems.length === 0, problems, hint: problems[0] || '' };
}
