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
    const prod = l.production || [];
    if (!prod.length) fail(`${tag}: needs at least one production item`);
    const prodIds = new Set();
    prod.forEach((p, pi) => {
      const pt = `${tag} production ${pi + 1}`;
      if (!p.id || !p.type || !p.cue || !p.answer || !p.why) fail(`${pt}: needs id/type/cue/answer/why`);
      if (!['type_word', 'spell', 'translate'].includes(p.type)) fail(`${pt}: unknown type ${p.type}`);
      if (p.type === 'spell' && !p.word) fail(`${pt}: spell needs word`);
      if (p.accepted !== undefined && !Array.isArray(p.accepted)) fail(`${pt}: accepted must be an array`);
      if (prodIds.has(p.id)) fail(`${pt}: duplicate id ${p.id}`);
      prodIds.add(p.id);
    });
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
export const placementQuestions: {level:number,q:string,opts:string[],skill:string}[]=${JSON.stringify(placement.map(({correct,...rest})=>rest))};
export const listeningItems:[string,string,string][]=${JSON.stringify(listening)};
export const dialogueScenarios:string[][]=${JSON.stringify(dialogues)};
export const dialogueAr:Record<string,string[]>=${JSON.stringify(dialogueAr)};
`;

// ---------- homework, derived from each lesson's own sentences ----------
// Distractors come from the same lesson first (same grammar point), then from the
// same level. Never from another level: a beginner option must never appear in an
// advanced question.
const exOf = (lesson) => lesson.steps.flatMap((s) => s.examples);
const cleanEnd = (s) => String(s).replace(/[.?!]$/, '').trim();
const wordCount = (s) => cleanEnd(s).split(/\s+/).filter(Boolean).length;
const hasToken = (s) => /\{\{/.test(String(s));
// An ordering or gap exercise needs a real sentence: a pair like "leaf — leave"
// or a list like "a, e, i, o, u" is not one.
const sentenceLike = (s) => {
  const w = cleanEnd(s).split(/\s+/).filter(Boolean);
  if (w.length < 3) return false;
  if (/[—–\/]/.test(s)) return false;
  const short = w.filter((x) => x.replace(/[^A-Za-z0-9']/g, '').length <= 1).length;
  return short / w.length <= 0.34;
};
// A meaning question needs a translation on the other side, not a teaching note.
const NOTE_AR = /(سؤال:|جملة عادية|تنتهي بـ|توضح|نفس الحرف|فاصلة|نكمل الجملة|ما تنساش|قاعدة|شرح)/;

// The gap must sit inside a real sentence: masking a one-word example ("Y")
// left a bare "___" with meaningless options (review, 21 Dec 2026).
const maskWord = (sentence) => {
  const words = cleanEnd(sentence).split(/\s+/).filter(Boolean);
  if (words.length < 4) return null;
  let best = 0;
  for (let i = 1; i < words.length; i++) if (words[i].length > words[best].length) best = i;
  const answer = words[best].replace(/^["'«(]+|["'»).,]+$/g, '');
  if (!answer || hasToken(answer)) return null;
  const masked = words.map((w, i) => (i === best ? '___' : w)).join(' ');
  return { masked, answer };
};

function homeworkFor(l, li, lv) {
  const lvId = lv.id;
  const seed = lvId + li + l.title;
  const saltOf = (salt) => lvId + li + l.title + salt;
  const clean = (x) => String(x).replace(/[.?!]$/, '').trim();
  const wc = (x) => clean(x).split(/\s+/).filter(Boolean).length;
  // Usable = a real sentence with a real translation. A pronunciation pair
  // ("leaf — leave") teaches nothing as a meaning question.
  const usable = (e) => !hasToken(e.en) && !hasToken(e.ar) && !NOTE_AR.test(e.ar) && !/[—–\/]/.test(e.en) && sentenceLike(e.en);

  const own = l.steps.flatMap((st) => st.examples.map((e) => ({ en: e.en, ar: e.ar, note: st.note })));
  // A homework question may only use a sentence the learner actually meets in the lesson: its
  // examples, its dialogue or its listening text. A word's own example sentence (w.example) is
  // rendered nowhere in the app — the lesson shows the word and its meaning only — so a question
  // built on it asked about a sentence the learner never saw (audit, 27 Dec 2026).
  const extra = ((l.dialogue || {}).lines || [])
    .map((ln) => ({ en: ln[0], ar: ln[1], note: (l.dialogue && l.dialogue.desc) || l.goal }))
    .concat(l.listening && l.listening.en ? [{ en: l.listening.en, ar: l.listening.ar, note: 'من نص السماع في الدرس.' }] : []);
  const ownPool = own.filter(usable);
  const extraPool = extra.filter(usable);
  const allPool = ownPool.concat(extraPool);

  const used = new Set();
  const take = (filter, salt) => {
    for (const source of [ownPool, extraPool]) {
      const list = source.filter((e) => !used.has(e.en) && filter(e));
      if (!list.length) continue;
      const pick = shuffle(list, saltOf(salt))[0];
      used.add(pick.en);
      return pick;
    }
    return null;
  };
  const key = (x) => String(x).toLowerCase().replace(/[\s.،,!؟?؛;:'"«»]+/g, ' ').trim();
  const pushUnique = (out, value, correct) => {
    const k = key(value);
    if (!k || k === key(correct)) return;
    if (out.some((o) => key(o) === k)) return;
    out.push(value);
  };
  const distract = (field, correct, salt) => {
    const out = [];
    for (const e of shuffle(allPool.filter((e) => key(e[field]) !== key(correct)), saltOf(salt))) {
      pushUnique(out, e[field], correct);
      if (out.length === 2) break;
    }
    for (const e of shuffle(lv.lessons.filter((x) => x !== l).flatMap(exOf), saltOf(salt + 'lv'))) {
      if (out.length === 2) break;
      if (hasToken(e[field])) continue;
      pushUnique(out, e[field], correct);
    }
    return out;
  };
  const fillOptions = (sentence, answer, salt) => {
    const words = clean(sentence).split(/\s+/).filter((w) => w && w !== answer);
    const seen = new Set([key(answer)]);
    const uniq = [];
    for (const w of words) { const k = key(w); if (k && !seen.has(k)) { seen.add(k); uniq.push(w); } }
    const more = [];
    for (const w of allPool.flatMap((e) => clean(e.en).split(/\s+/))) {
      const k = key(w); if (!k || seen.has(k)) continue; seen.add(k); more.push(w);
    }
    const picks = [...shuffle(uniq, saltOf(salt + 'a')), ...shuffle(more, saltOf(salt + 'b'))].slice(0, 2);
    return shuffle([answer, ...picks], saltOf(salt + 'o'));
  };

  const meaningItem = (ex, salt) => ex && {
    type: 'choice',
    prompt: 'شن معنى هذه الجملة؟',
    sentence: ex.en,
    options: shuffle([ex.ar, ...distract('ar', ex.ar, salt)], seed + salt),
    answer: ex.ar,
    why: ex.note,
  };
  const sayItem = (ex, salt) => ex && {
    type: 'choice',
    prompt: 'كيف تقول هذا بالإنجليزي؟',
    sentence: ex.ar,
    options: shuffle([ex.en, ...distract('en', ex.en, salt)], seed + salt),
    answer: ex.en,
    why: ex.note,
  };
  const orderItem = (ex, salt) => ex && {
    type: 'order',
    prompt: 'رتّب الكلمات لتكوين جملة صحيحة.',
    options: shuffle(clean(ex.en).split(/\s+/).filter(Boolean), seed + salt),
    answer: clean(ex.en),
    why: ex.note,
  };
  const fillItem = (ex, salt) => {
    if (!ex) return null;
    const g = maskWord(ex.en);
    if (!g) return null;
    return {
      type: 'fill',
      prompt: 'كمّل الفراغ بالكلمة الصح.',
      sentence: g.masked,
      options: fillOptions(ex.en, g.answer, salt),
      answer: g.answer,
      // Feedback teaches the whole sentence, not just the missing word.
      why: `الجملة كاملة: «${clean(ex.en)}» — ${String(ex.ar).replace(/[.؟!]+$/, '')}. ${ex.note}`,
    };
  };

  const items = [];
  const add = (item) => { if (item) items.push(item); };
  // Ordering and gapping need a short sentence: a two-sentence listening line or a long dialogue
  // turn makes an unreadable pile of words at A0/A1.
  const orderable = (e) => wc(e.en) >= 3 && wc(e.en) <= 10;
  const gapable = (e) => wc(e.en) >= 4 && wc(e.en) <= 10;
  add(meaningItem(take(() => true, 'q1'), 'q1'));
  add(orderItem(take(orderable, 'q2'), 'q2'));
  add(fillItem(take(gapable, 'q3'), 'q3'));
  add(sayItem(take(() => true, 'q4'), 'q4'));
  add(orderItem(take(orderable, 'q5'), 'q5'));
  add(fillItem(take(gapable, 'q6'), 'q6'));
  add(sayItem(take(() => true, 'q7'), 'q7'));
  let k = 0;
  while (items.length < 5 && k < 12) {
    k += 1;
    add(items.length % 2 === 0 ? meaningItem(take(() => true, 'top' + k), 'top' + k) : sayItem(take(() => true, 'top' + k), 'top' + k));
  }
  // A lesson whose examples are single letters or word pairs (the A0 phonics lessons) has no
  // sentence to order or gap, so it can end up under the five items the pass mark needs. Its own
  // word list is on screen in the lesson, so word-meaning items keep the homework answerable and
  // passable without reaching outside the lesson.
  const wordPool = (l.words || []).filter((w) => w.en && w.ar);
  let wi = 0;
  while (items.length < 5 && wi < wordPool.length) {
    const w = wordPool[wi++];
    const others = wordPool.filter((x) => key(x.ar) !== key(w.ar)).map((x) => x.ar);
    const options = shuffle([w.ar, ...shuffle(others, saltOf('w' + wi)).slice(0, 2)], saltOf('wo' + wi));
    if (options.length < 3) continue;
    add({ type: 'choice', prompt: 'شن معنى هذه الكلمة؟', sentence: w.en, options, answer: w.ar, why: `كلمة من درس «${l.title}»: «${w.en}» = ${w.ar}.` });
  }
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

// ---------- emit production.ts ----------
const productionBlocks = levels.flatMap((lv) =>
  lv.lessons.map((l) => `  ${q(l.title)}: ${JSON.stringify(l.production)}`)
);
const productionTs = `// GENERATED by scripts/build-content.mjs from content/levels/*.json — do not edit by hand.
// Production exercises: the learner writes English instead of picking an option.
// Schema, grading and the feedback flow: content/PRODUCTION_SPEC.md.
export type ProductionType = 'type_word' | 'spell' | 'translate';
export type ProductionItem = {
  id: string;
  type: ProductionType;
  cue: string;
  answer: string;
  accepted: string[];
  hint?: string;
  word?: string;
  why: string;
};
export const lessonProduction: Record<string, ProductionItem[]> = {
${productionBlocks.join(',\n')},
};
`;
fs.writeFileSync(path.join(outDir, 'production.ts'), productionTs);

const prodOut = {};
for (const lv of levels) lv.lessons.forEach((l) => (prodOut[l.title] = l.production));
fs.writeFileSync(path.join(hwOut, 'production.json'), JSON.stringify(prodOut, null, 1));

fs.writeFileSync(path.join(outDir, 'curriculum.ts'), curriculumTs);
// مفتاح الإجابات في ملف منفصل، ما يتحمّلش إلا لما المتعلم يبدا اختبار تحديد المستوى
fs.writeFileSync(path.join(outDir, 'placement-key.ts'), `// GENERATED by scripts/build-content.mjs — do not edit by hand.\n// Answers for placementQuestions, same order. Loaded on demand (dynamic import) so the key is not in the page bundle.\nexport const placementKey:number[]=${JSON.stringify(placement.map((q) => q.correct))};\n`);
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
