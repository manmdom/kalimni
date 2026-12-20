// Builds the app's content modules from content/levels/*.json.
// Run: node scripts/build-content.mjs
// Writes src/app/curriculum.ts, src/app/lessons.ts, src/app/vocabulary.ts, src/app/patterns.ts.
// Never edit those four by hand: edit the JSON and run this.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(root, 'content', 'levels');
const outDir = path.join(root, 'src', 'app');

const ORDER = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];
const MIN_LESSONS = 25;

const errors = [];
const fail = (m) => errors.push(m);

const files = fs.readdirSync(contentDir).filter((f) => /^[a-z]\d\.json$/.test(f));
const levels = files
  .map((f) => JSON.parse(fs.readFileSync(path.join(contentDir, f), 'utf8')))
  .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

if (!levels.length) fail('no level files found in content/levels');

// ---------- validation ----------
const titles = new Set();
const wordKeys = new Set();
const dialogueTitles = new Set();
const patternKeys = new Set();
for (const lv of levels) {
  if (!ORDER.includes(lv.id)) fail(`${lv.id}: unknown level id`);
  if (!lv.name || !lv.goal) fail(`${lv.id}: missing name or goal`);
  if (lv.lessons.length < MIN_LESSONS) fail(`${lv.id}: only ${lv.lessons.length} lessons (need ${MIN_LESSONS})`);
  lv.lessons.forEach((l, i) => {
    const tag = `${lv.id} lesson ${i + 1} (${l.title})`;
    if (!l.title || !l.topic || !l.goal) fail(`${tag}: missing title/topic/goal`);
    if (titles.has(l.title)) fail(`${tag}: duplicate lesson title`);
    titles.add(l.title);
    if (!Number.isFinite(l.minutes) || l.minutes < 3 || l.minutes > 30) fail(`${tag}: bad minutes`);
    if (!Array.isArray(l.steps) || l.steps.length < 2) fail(`${tag}: needs at least 2 steps`);
    (l.steps || []).forEach((s, si) => {
      const st = `${tag} step ${si + 1}`;
      if (!s.title || !s.note) fail(`${st}: missing title/note`);
      if (!Array.isArray(s.examples) || s.examples.length < 3) fail(`${st}: needs at least 3 examples`);
      (s.examples || []).forEach((ex) => {
        if (!ex.en || !ex.ar) fail(`${st}: example missing en/ar`);
      });
      const q = s.quiz;
      if (!q) return fail(`${st}: missing quiz`);
      if (!q.q || !q.why) fail(`${st}: quiz missing q/why`);
      if (!Array.isArray(q.opts) || q.opts.length !== 3) fail(`${st}: quiz needs exactly 3 options`);
      if (!(q.correct >= 0 && q.correct < (q.opts || []).length)) fail(`${st}: quiz correct index out of range`);
      if (new Set(q.opts).size !== (q.opts || []).length) fail(`${st}: duplicate quiz options`);
      if (q.whyWrong !== undefined) {
        if (!Array.isArray(q.whyWrong) || q.whyWrong.length !== 3) fail(`${st}: whyWrong needs 3 entries`);
        else if (!q.whyWrong[q.correct]) fail(`${st}: whyWrong has no text for the correct option`);
        else if (q.whyWrong.some((w, wi) => wi !== q.correct && !w)) fail(`${st}: whyWrong has an empty wrong-option reason`);
      }
    });
    const words = l.words || [];
    if (words.length < 6) fail(`${tag}: needs at least 6 words`);
    words.forEach((w) => {
      if (!w.en || !w.ar || !w.example || !w.exAr || !w.category) fail(`${tag}: word ${w.en || '?'} incomplete`);
      const k = w.en.toLowerCase();
      if (wordKeys.has(k)) fail(`${tag}: duplicate word "${w.en}"`);
      wordKeys.add(k);
    });
    if (!l.listening || !l.listening.en || !l.listening.ar) fail(`${tag}: missing listening`);
    const d = l.dialogue;
    if (!d || !d.title || !d.desc || !Array.isArray(d.lines) || d.lines.length < 4) fail(`${tag}: dialogue needs title/desc/4+ lines`);
    if (d) {
      if (dialogueTitles.has(d.title)) fail(`${tag}: duplicate dialogue title "${d.title}"`);
      dialogueTitles.add(d.title);
      (d.lines || []).forEach((ln, li) => {
        if (!Array.isArray(ln) || ln.length !== 2 || !ln[0] || !ln[1]) fail(`${tag}: dialogue line ${li + 1} needs [en, ar]`);
      });
    }
    const patterns = l.patterns || [];
    patterns.forEach((p) => {
      if (!p.en || !p.ar || !p.use) fail(`${tag}: pattern missing en/ar/use`);
      const k = (p.en || '').toLowerCase();
      if (patternKeys.has(k)) fail(`${tag}: duplicate pattern "${p.en}"`);
      patternKeys.add(k);
    });
  });
}
if (errors.length) {
  console.error('CONTENT ERRORS:\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}

// ---------- helpers ----------
const q = (s) => JSON.stringify(s);
const hash = (s) => {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36);
};
const shuffle = (arr, seed) => {
  const a = [...arr];
  let s = parseInt(hash(seed).slice(0, 6), 36) || 7;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const maskWord = (sentence) => {
  const words = sentence.replace(/[.?!,]$/, '').split(' ');
  let best = 0;
  for (let i = 1; i < words.length; i++) if (words[i].length > words[best].length) best = i;
  const answer = words[best];
  const masked = words.map((w, i) => (i === best ? '___' : w)).join(' ');
  return { masked, answer };
};

// ---------- placement questions (kept from the original app) ----------
const placement = [
  { level: 0, q: 'Which letter comes after B?', opts: ['A', 'C', 'D'], correct: 1, skill: 'الحروف' },
  { level: 0, q: '“Good morning” معناها:', opts: ['تصبح على خير', 'صباح الخير', 'شكراً'], correct: 1, skill: 'المفردات' },
  { level: 0, q: 'Choose the greeting:', opts: ['Hello!', 'Blue', 'Seven'], correct: 0, skill: 'المفردات' },
  { level: 1, q: 'I ___ from Libya.', opts: ['is', 'am', 'are'], correct: 1, skill: 'القواعد' },
  { level: 1, q: '“Where is the bus stop?” يسأل عن:', opts: ['السعر', 'مكان موقف الحافلة', 'الوقت'], correct: 1, skill: 'الفهم' },
  { level: 1, q: 'She ___ coffee every morning.', opts: ['drink', 'drinks', 'drinking'], correct: 1, skill: 'القواعد' },
  { level: 2, q: 'Yesterday, we ___ to the old city.', opts: ['go', 'went', 'gone'], correct: 1, skill: 'القواعد' },
  { level: 2, q: 'How ___ apples do we need?', opts: ['much', 'many', 'any'], correct: 1, skill: 'القواعد' },
  { level: 2, q: '“Could you tell me how to get to the airport?” هو:', opts: ['طلب مهذب للاتجاهات', 'شكوى', 'دعوة'], correct: 0, skill: 'الفهم' },
  { level: 3, q: 'I have ___ in Benghazi since 2020.', opts: ['live', 'lived', 'living'], correct: 1, skill: 'القواعد' },
  { level: 3, q: 'If it rains, we ___ the match.', opts: ['cancelled', 'will cancel', 'would cancelled'], correct: 1, skill: 'القواعد' },
  { level: 3, q: 'Choose the most natural response: “I think we should leave early.”', opts: ['That sounds sensible.', 'I am agree.', 'Yes, I do leaving.'], correct: 0, skill: 'التواصل' },
  { level: 4, q: 'The report ___ by the team last week.', opts: ['completed', 'was completed', 'has completing'], correct: 1, skill: 'القواعد' },
  { level: 4, q: '“Despite the delay, the meeting went ahead.” Despite signals:', opts: ['contrast', 'cause', 'addition'], correct: 0, skill: 'المفردات' },
  { level: 4, q: 'Choose a diplomatic disagreement:', opts: ['That is nonsense.', 'I see your point, though I interpret the data differently.', 'You are wrong.'], correct: 1, skill: 'التواصل' },
  { level: 5, q: 'Rarely ___ such a compelling argument.', opts: ['I have heard', 'have I heard', 'I heard have'], correct: 1, skill: 'القواعد' },
  { level: 5, q: '“The proposal is tenable” most nearly means:', opts: ['It can be defended or maintained.', 'It is expensive.', 'It is unfinished.'], correct: 0, skill: 'المفردات' },
  { level: 5, q: 'Choose the clearest formal phrasing:', opts: ['The results suggest a cautious revision may be warranted.', 'Results say change maybe good.', 'We gotta change it.'], correct: 0, skill: 'الكتابة' },
];

// ---------- emit curriculum.ts ----------
const levelBlocks = levels.map((lv) => {
  const lessons = lv.lessons.map((l) => `{title:${q(l.title)},topic:${q(l.topic)},minutes:${l.minutes}}`).join(',');
  return `{id:${q(lv.id)},name:${q(lv.name)},goal:${q(lv.goal)},lessons:[${lessons}]}`;
});

const listening = levels.flatMap((lv) => lv.lessons.map((l) => [lv.id, l.listening.en, l.listening.ar]));
const dialogues = levels.flatMap((lv) => lv.lessons.map((l) => [l.dialogue.title, lv.id, l.dialogue.desc, ...l.dialogue.lines.map((x) => x[0])]));
const dialogueAr = Object.fromEntries(levels.flatMap((lv) => lv.lessons.map((l) => [l.dialogue.title, l.dialogue.lines.map((x) => x[1])])));

const curriculumTs = `// GENERATED by scripts/build-content.mjs from content/levels/*.json — do not edit by hand.
export type LevelId='A0'|'A1'|'A2'|'B1'|'B2'|'C1';
export const levels:{id:LevelId,name:string,goal:string,lessons:{title:string,topic:string,minutes:number}[]}[]=[
${levelBlocks.join(',\n')}
];
export const placementQuestions=${JSON.stringify(placement)};
export const listeningItems:[string,string,string][]=${JSON.stringify(listening)};
export const dialogueScenarios:string[][]=${JSON.stringify(dialogues)};
export const dialogueAr:Record<string,string[]>=${JSON.stringify(dialogueAr)};
`;

// ---------- homework, derived from each lesson's own sentences ----------
// Distractors come from the same lesson first (same grammar point), then from the
// same level. Never from another level: a beginner option must never appear in an
// advanced question.
const exOf = (lesson) => lesson.steps.flatMap((s) => s.examples);

function homeworkFor(l, li, lv) {
  const lvId = lv.id;
  const ownEx = exOf(l);
  const levelEx = lv.lessons.filter((x) => x !== l).flatMap(exOf);
  const pickDistract = (correct, field, salt) => {
    const out = [];
    for (const e of shuffle(ownEx.filter((e) => e[field] !== correct), seedSalt(l, li, salt + 'own'))) {
      if (!out.includes(e[field])) out.push(e[field]);
      if (out.length === 2) return out;
    }
    for (const e of shuffle(levelEx.filter((e) => e[field] !== correct), seedSalt(l, li, salt + 'lv'))) {
      if (!out.includes(e[field])) out.push(e[field]);
      if (out.length === 2) return out;
    }
    return out;
  };
  const seed = lvId + li + l.title;
  const seedSalt = (lesson, index, salt) => lvId + index + lesson.title + salt;
  const distractAr = (correct) => pickDistract(correct, 'ar', 'ar');
  const distractEn = (correct) => pickDistract(correct, 'en', 'en');
  const fillOptions = (sentence, answer, salt) => {
    const words = sentence.replace(/[.?!]$/, '').split(' ').filter((w) => w && w !== answer);
    const uniq = [...new Set(words)];
    const extra = [...new Set(lv.lessons.flatMap(exOf).flatMap((e) => e.en.replace(/[.?!]$/, '').split(' ')))]
      .filter((w) => w && w !== answer && !uniq.includes(w));
    const picks = [...shuffle(uniq, seedSalt(l, li, salt + 'a')), ...shuffle(extra, seedSalt(l, li, salt + 'b'))].slice(0, 2);
    return shuffle([answer, ...picks], seedSalt(l, li, salt + 'o'));
  };

  const picks = [l.steps[0].examples[0], l.steps[0].examples[1], l.steps[0].examples[2], l.steps[1].examples[0], l.steps[1].examples[1], l.steps[1].examples[2]];
  const notes = [l.steps[0].note, l.steps[0].note, l.steps[0].note, l.steps[1].note, l.steps[1].note, l.steps[1].note];
  const items = [];
  // 1. meaning of a sentence
  items.push({
    type: 'choice',
    prompt: 'شن معنى هذه الجملة؟',
    sentence: picks[0].en,
    options: shuffle([picks[0].ar, ...distractAr(picks[0].ar)], seed + 'q1'),
    answer: picks[0].ar,
    why: notes[0],
  });
  // Sentences long enough to be worth reordering (a single word or letter is
  // not an ordering task), each with the note of the step it came from.
  const orderPool = [];
  for (const st of l.steps) {
    for (const e of st.examples) {
      const clean = String(e.en).replace(/[.?!]$/, '');
      if (clean.split(/\s+/).filter(Boolean).length >= 3) orderPool.push({ en: clean, why: st.note });
    }
  }
  const orderSeeds = shuffle([...new Set(orderPool.map((o) => o.en))], seed + 'ord');
  const orderItem = (i, salt) => {
    const en = orderSeeds[i];
    if (!en) return null;
    const src = orderPool.find((o) => o.en === en);
    return {
      type: 'order',
      prompt: 'رتّب الكلمات لتكوين جملة صحيحة.',
      options: shuffle(en.split(' '), seed + salt),
      answer: en,
      why: src.why,
    };
  };
  const meaningItem = (ex, note, salt) => ({
    type: 'choice',
    prompt: 'شن معنى هذه الجملة؟',
    sentence: ex.en,
    options: shuffle([ex.ar, ...distractAr(ex.ar)], seed + salt),
    answer: ex.ar,
    why: note,
  });
  // 2. order the words
  items.push(orderItem(0, 'q2') || meaningItem(picks[1], notes[1], 'q2'));
  // 3. fill the gap
  const g1 = maskWord(picks[2].en);
  items.push({
    type: 'fill',
    prompt: 'كمّل الفراغ بالكلمة الصح.',
    sentence: g1.masked,
    options: fillOptions(picks[2].en, g1.answer, 'q3'),
    answer: g1.answer,
    why: notes[2],
  });
  // 4. say it in English
  items.push({
    type: 'choice',
    prompt: 'كيف تقول هذا بالإنجليزي؟',
    sentence: picks[3].ar,
    options: shuffle([picks[3].en, ...distractEn(picks[3].en)], seed + 'q4'),
    answer: picks[3].en,
    why: notes[3],
  });
  // 5. order the words (second step)
  items.push(orderItem(1, 'q5') || meaningItem(picks[4], notes[4], 'q5'));
  // 6. fill the gap (second step)
  const g2 = maskWord(picks[5].en);
  items.push({
    type: 'fill',
    prompt: 'كمّل الفراغ بالكلمة الصح.',
    sentence: g2.masked,
    options: fillOptions(picks[5].en, g2.answer, 'q6'),
    answer: g2.answer,
    why: notes[5],
  });
  // 7. say it in English (second step, last example)
  items.push({
    type: 'choice',
    prompt: 'كيف تقول هذا بالإنجليزي؟',
    sentence: l.steps[1].examples[2].ar,
    options: shuffle([l.steps[1].examples[2].en, ...distractEn(l.steps[1].examples[2].en)], seed + 'q7'),
    answer: l.steps[1].examples[2].en,
    why: notes[5],
  });
  return items;
}

// ---------- emit lessons.ts ----------
const lessonBlocks = levels.flatMap((lv, lvi) =>
  lv.lessons.map((l, li) => {
    const steps = l.steps
      .map((s) => {
        const whyWrong = s.quiz.whyWrong ? `,whyWrong:[${s.quiz.whyWrong.map(q).join(',')}]` : '';
        return `    {title:${q(s.title)},examples:[${s.examples.map((ex) => `{en:${q(ex.en)},ar:${q(ex.ar)}}`).join(',')}],note:${q(s.note)},quiz:{q:${q(s.quiz.q)},opts:[${s.quiz.opts.map(q).join(',')}],correct:${s.quiz.correct},why:${q(s.quiz.why)}${whyWrong}}}`;
      })
      .join(',\n');
    const patterns = (l.patterns || []).map((p) => `{en:${q(p.en)},ar:${q(p.ar)},use:${q(p.use)}}`).join(',');
    const lwords = l.words.map((w) => `{en:${q(w.en)},ar:${q(w.ar)}}`).join(',');
    const hw = homeworkFor(l, li, lv);
    return `  ${q(l.title)}: {\n    goal: ${q(l.goal)},\n    id: ${q(lv.id.toLowerCase() + '-' + String(li + 1).padStart(2, '0'))},\n    patterns: [${patterns}],\n    words: [${lwords}],\n    homework: ${JSON.stringify(hw)},\n    steps: [\n${steps},\n    ],\n  }`;
  })
);
const lessonsTs = `// GENERATED by scripts/build-content.mjs from content/levels/*.json — do not edit by hand.
export type LessonQuiz = { q: string; opts: string[]; correct: number; why: string; whyWrong?: string[] };
export type LessonStep = { title: string; examples: { en: string; ar: string }[]; note: string; quiz: LessonQuiz };
export type LessonPattern = { en: string; ar: string; use: string };
export type HomeworkItem = { type: 'choice' | 'fill' | 'order'; prompt: string; sentence?: string; options: string[]; answer: string; why: string };
export type LessonContent = { goal: string; id: string; patterns: LessonPattern[]; words: { en: string; ar: string }[]; homework: HomeworkItem[]; steps: LessonStep[] };

export const lessonContent: Record<string, LessonContent> = {
${lessonBlocks.join(',\n')},
};
`;

// ---------- emit vocabulary.ts ----------
const words = levels.flatMap((lv) => lv.lessons.flatMap((l) => l.words.map((w) => ({ ...w, level: lv.id }))));
const vocabularyTs = `// GENERATED by scripts/build-content.mjs from content/levels/*.json — do not edit by hand.
export type Word={en:string,ar:string,example:string,exAr:string,category:string,level:string};
export const words:Word[]=[
${words.map((w) => `{en:${q(w.en)},ar:${q(w.ar)},example:${q(w.example)},exAr:${q(w.exAr)},category:${q(w.category)},level:${q(w.level)}}`).join(',\n')}
];
`;

// ---------- emit patterns.ts ----------
const patterns = levels.flatMap((lv) =>
  lv.lessons.flatMap((l) => (l.patterns || []).map((p) => ({ ...p, level: lv.id, lesson: l.title })))
);
const patternsTs = `// GENERATED by scripts/build-content.mjs from content/levels/*.json — do not edit by hand.
export type Pattern={en:string;ar:string;use:string;level:string;lesson:string};
export const patterns:Pattern[]=[
${patterns.map((p) => `{en:${q(p.en)},ar:${q(p.ar)},use:${q(p.use)},level:${q(p.level)},lesson:${q(p.lesson)}}`).join(',\n')}
];
`;

// a machine-readable copy of the derived homework, for review tooling
const hwOut = path.join(root, 'content', 'generated');
fs.mkdirSync(hwOut, { recursive: true });
const hwAll = {};
for (const lv of levels) lv.lessons.forEach((l) => (hwAll[l.title] = homeworkFor(l, lv.lessons.indexOf(l), lv)));
fs.writeFileSync(path.join(hwOut, 'homework.json'), JSON.stringify(hwAll, null, 1));

fs.writeFileSync(path.join(outDir, 'curriculum.ts'), curriculumTs);
fs.writeFileSync(path.join(outDir, 'lessons.ts'), lessonsTs);
fs.writeFileSync(path.join(outDir, 'vocabulary.ts'), vocabularyTs);
fs.writeFileSync(path.join(outDir, 'patterns.ts'), patternsTs);

// ---------- stats ----------
const stats = levels.map((lv) => {
  const steps = lv.lessons.reduce((n, l) => n + l.steps.length, 0);
  const w = lv.lessons.reduce((n, l) => n + l.words.length, 0);
  const p = lv.lessons.reduce((n, l) => n + (l.patterns || []).length, 0);
  const withWhy = lv.lessons.reduce((n, l) => n + l.steps.filter((s) => s.quiz.whyWrong).length, 0);
  const minutes = lv.lessons.reduce((n, l) => n + l.minutes, 0);
  return `${lv.id}: ${lv.lessons.length} lessons, ${steps} steps (${withWhy} with per-option reasons), ${w} words, ${p} patterns, ${minutes} min`;
});
console.log('Built content:');
console.log(stats.map((s) => '  ' + s).join('\n'));
console.log(`  TOTAL: ${levels.reduce((n, lv) => n + lv.lessons.length, 0)} lessons, ${words.length} words, ${patterns.length} patterns`);
