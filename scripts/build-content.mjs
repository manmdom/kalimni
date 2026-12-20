// Builds the app's content modules from content/levels/*.json.
// Run: node scripts/build-content.mjs
// Writes src/app/curriculum.ts, src/app/lessons.ts, src/app/vocabulary.ts.
// Never edit those three by hand: edit the JSON and run this.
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

const files = fs.readdirSync(contentDir).filter((f) => f.endsWith('.json'));
const levels = files
  .map((f) => JSON.parse(fs.readFileSync(path.join(contentDir, f), 'utf8')))
  .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

if (!levels.length) fail('no level files found in content/levels');

// ---------- validation ----------
const titles = new Set();
const wordKeys = new Set();
const dialogueTitles = new Set();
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
  });
}
if (errors.length) {
  console.error('CONTENT ERRORS:\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}

// ---------- helpers ----------
const q = (s) => JSON.stringify(s);
const arDigits = (n) => String(n).replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[+c]);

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

// ---------- emit lessons.ts ----------
const lessonBlocks = levels.flatMap((lv) =>
  lv.lessons.map((l) => {
    const steps = l.steps
      .map(
        (s) => `    {title:${q(s.title)},examples:[${s.examples.map((ex) => `{en:${q(ex.en)},ar:${q(ex.ar)}}`).join(',')}],note:${q(s.note)},quiz:{q:${q(s.quiz.q)},opts:[${s.quiz.opts.map(q).join(',')}],correct:${s.quiz.correct},why:${q(s.quiz.why)}}}`
      )
      .join(',\n');
    return `  ${q(l.title)}: {\n    goal: ${q(l.goal)},\n    steps: [\n${steps},\n    ],\n  }`;
  })
);
const lessonsTs = `// GENERATED by scripts/build-content.mjs from content/levels/*.json — do not edit by hand.
export type LessonQuiz = { q: string; opts: string[]; correct: number; why: string };
export type LessonStep = { title: string; examples: { en: string; ar: string }[]; note: string; quiz: LessonQuiz };
export type LessonContent = { goal: string; steps: LessonStep[] };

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

fs.writeFileSync(path.join(outDir, 'curriculum.ts'), curriculumTs);
fs.writeFileSync(path.join(outDir, 'lessons.ts'), lessonsTs);
fs.writeFileSync(path.join(outDir, 'vocabulary.ts'), vocabularyTs);

// ---------- stats ----------
const stats = levels.map((lv) => {
  const steps = lv.lessons.reduce((n, l) => n + l.steps.length, 0);
  const w = lv.lessons.reduce((n, l) => n + l.words.length, 0);
  const minutes = lv.lessons.reduce((n, l) => n + l.minutes, 0);
  return `${lv.id}: ${lv.lessons.length} lessons, ${steps} steps, ${w} words, ${lv.lessons.length} listening, ${lv.lessons.length} dialogues, ${minutes} min`;
});
console.log('Built content:');
console.log(stats.map((s) => '  ' + s).join('\n'));
console.log(`  TOTAL: ${levels.reduce((n, lv) => n + lv.lessons.length, 0)} lessons, ${words.length} words`);
