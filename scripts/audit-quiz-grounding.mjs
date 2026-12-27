// Is every lesson question built on that lesson's own content?
//
//   npm run check:quiz
//
// A review aid, like check-content.mjs: it prints findings and always exits 0.
//
// What it checks, for all 183 lessons:
//   1. every homework item (content/generated/homework.json) must be built on something the
//      learner meets in the lesson itself: a step example, a dialogue line, the listening text,
//      or one of the lesson's words. A word's example sentence is shown nowhere in the app, so
//      it does not count.
//   2. every homework keeps enough items for its own pass mark (the app needs 4 correct).
//   3. a step's quick quiz should test the point of its own step. This part is advisory: a quiz
//      that applies the step's rule to a new short sentence is fine even when the exact form is
//      not printed in the note, so its hits are listed for an eye pass, not counted as failures.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const levelsDir = path.join(root, 'content', 'levels');
const hwPath = path.join(root, 'content', 'generated', 'homework.json');

const norm = (s) =>
  String(s || '')
    .replace(/[\u2018\u2019]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const STOP = new Set(`a an the is are am was were be been being do does did done doing have has had having to of in on at for with from by about into over after before between out up down off again then once here there when where why how all any both each few more most other some such no nor not only own same so than too very can will just should now i you he she it we they me him her us them my your his its our their this that these those what which who whom whose yes ok okay please sentence sentences word words correct wrong answer answers question questions option options choose pick meaning means mean blank gap complete fill order listen read write say tell english arabic lesson exercise quiz test`.split(/\s+/));

const files = fs.readdirSync(levelsDir).filter((f) => /^[a-z]\d\.json$/.test(f)).sort();
const levels = files.map((f) => JSON.parse(fs.readFileSync(path.join(levelsDir, f), 'utf8')));
const homework = fs.existsSync(hwPath) ? JSON.parse(fs.readFileSync(hwPath, 'utf8')) : {};

let lessons = 0;
let stepQuizzes = 0;
let hwItems = 0;
const outside = [];
const thin = [];
const review = [];

for (const lv of levels) {
  for (const lesson of lv.lessons) {
    lessons += 1;
    const tag = `${lv.id} · ${lesson.title}`;

    // everything the learner meets in this lesson
    const en = new Set();
    const ar = new Set();
    const words = new Set();
    for (const st of lesson.steps || []) {
      for (const ex of st.examples || []) {
        en.add(norm(ex.en));
        ar.add(norm(ex.ar));
      }
    }
    for (const line of (lesson.dialogue || {}).lines || []) {
      if (!Array.isArray(line)) continue;
      en.add(norm(line[0]));
      ar.add(norm(line[1]));
    }
    if ((lesson.listening || {}).en) en.add(norm(lesson.listening.en));
    if ((lesson.listening || {}).ar) ar.add(norm(lesson.listening.ar));
    for (const w of lesson.words || []) words.add(norm(w.en));

    // 1. homework items built on this lesson's own material
    const items = homework[lesson.title] || [];
    if (items.length < 4) thin.push(`${tag}: ${items.length} واجب فقط (النجاح يحتاج 4)`);
    for (const [i, it] of items.entries()) {
      hwItems += 1;
      const where = `${tag} · واجب ${i + 1} (${it.type})`;
      let ok;
      if (it.type === 'fill') ok = en.has(norm(String(it.sentence).replace('___', it.answer)));
      else if (it.type === 'order') ok = en.has(norm(it.answer));
      else if (words.has(norm(it.sentence))) ok = true; // a word-meaning item, the word is on screen
      else if (/[A-Za-z]{2}/.test(it.sentence || '') && !/[\u0600-\u06ff]/.test(it.sentence || '')) ok = en.has(norm(it.sentence));
      else ok = ar.has(norm(it.sentence)); // "how do you say this in English?" shows the Arabic line
      if (!ok) outside.push(`${where}: «${it.sentence || it.answer}»`);
    }

    // 2. step quizzes: advisory only
    for (const st of lesson.steps || []) {
      const q = st.quiz;
      if (!q) continue;
      stepQuizzes += 1;
      const stepText = norm([st.title, st.note, ...(st.examples || []).flatMap((e) => [e.en, e.ar])].join(' '));
      const answer = norm(q.opts[q.correct]);
      if (!answer) continue;
      const tokens = answer.split(' ').filter((w) => w.length > 1 && !STOP.has(w));
      const hit = stepText.includes(answer) || tokens.some((w) => stepText.includes(w));
      if (!hit) review.push(`${tag} · «${st.title}»: جوابه «${q.opts[q.correct]}» — شوفه بالعين`);
    }
  }
}

console.log(`تقرير أسئلة الدروس — ${levels.length} مستوى، ${lessons} درس`);
console.log(`الأسئلة السريعة: ${stepQuizzes} · أسئلة الواجب: ${hwItems} · المجموع ${stepQuizzes + hwItems}`);
console.log(`1) أسئلة واجب على شي مش في الدرس: ${outside.length}`);
console.log(`2) واجبات أقل من 4 أسئلة: ${thin.length}`);
console.log(`3) أسئلة سريعة تحتاج مراجعة عين (قاعدتها في الخطوة بس الصيغة نفسها ما مكتوبة): ${review.length}`);
for (const line of [...outside, ...thin]) console.log('   ✗ ' + line);
for (const line of review.slice(0, 25)) console.log('   ~ ' + line);
if (!outside.length && !thin.length) console.log('كل سؤال واجب جاي من درس نفسه.');
