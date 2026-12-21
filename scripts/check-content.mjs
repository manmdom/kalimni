// Content report for content/levels/*.json. Prints findings and always exits 0:
// it is a review aid, not a build gate.
//
//   npm run check:content
//
// Checks:
//   1. duplicate ids across every production item, and duplicate lesson titles inside a level
//   2. production items missing answer / accepted / cue / hint / why
//   3. English sentence length against the level it sits in
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'content', 'levels');

// words per sentence that are comfortable for a level
const LIMIT = { A0: 8, A1: 12, A2: 16, B1: 20, B2: 26, C1: 32 };

const words = (s) => (String(s || '').trim().match(/[A-Za-z][A-Za-z'’-]*/g) || []).length;
const sentences = (s) => String(s || '').split(/[.!?]+/).map((x) => x.trim()).filter(Boolean);

const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
if (!files.length) {
  console.log('no content/levels/*.json found');
  process.exit(0);
}

const ids = new Map();
const dupIds = [];
const missing = [];
const longSentences = [];
const dupTitles = [];
let lessons = 0;
let production = 0;

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  const level = data.id || file.replace('.json', '').toUpperCase();
  const limit = LIMIT[level] || 20;
  const seenTitles = new Set();

  for (const lesson of data.lessons || []) {
    lessons += 1;
    if (seenTitles.has(lesson.title)) dupTitles.push(`${level}: ${lesson.title}`);
    seenTitles.add(lesson.title);

    for (const item of lesson.production || []) {
      production += 1;
      if (item.id) {
        if (ids.has(item.id)) dupIds.push(`${item.id} (${ids.get(item.id)} و${level} · ${lesson.title})`);
        else ids.set(item.id, level + ' · ' + lesson.title);
      } else {
        missing.push(`${level} · ${lesson.title}: بند بلا id`);
      }
      for (const field of ['cue', 'answer', 'accepted', 'hint', 'why']) {
        if (!(field in item)) missing.push(`${item.id || '(بلا id)'}: مافيش حقل ${field}`);
        else if (field !== 'accepted' && !String(item[field] || '').trim()) missing.push(`${item.id || '(بلا id)'}: ${field} فاضي`);
      }
    }

    const texts = [];
    if (lesson.listening?.en) texts.push(['listening', lesson.listening.en]);
    for (const [i, st] of (lesson.steps || []).entries()) {
      for (const key of ['sentence', 'en', 'text']) if (st && typeof st[key] === 'string') texts.push(['steps[' + i + ']', st[key]]);
    }
    for (const [i, w] of (lesson.words || []).entries()) {
      if (w?.example) texts.push(['words[' + i + ']', w.example]);
      if (w?.en && !w.en.includes(' ')) texts.push(['words[' + i + ']', w.en]);
    }
    for (const [src, text] of texts) {
      for (const s of sentences(text)) {
        const n = words(s);
        if (n > limit) longSentences.push(`${level} · ${lesson.title} · ${src}: ${n} كلمة (الحد ${limit}) — "${s.slice(0, 70)}"`);
      }
    }
  }
}

const show = (list, n = 8) => list.slice(0, n).map((x) => '   - ' + x).join('\n');

console.log('تقرير المحتوى — ' + files.length + ' ملف مستوى، ' + lessons + ' درس، ' + production + ' تمرين إنتاج');
console.log('');

console.log(`1) تكرار المعرّفات: ${dupIds.length}`);
if (dupIds.length) console.log(show(dupIds));

console.log(`2) حقول ناقصة في تمارين الإنتاج: ${missing.length}`);
if (missing.length) console.log(show(missing, 12));

console.log(`3) جمل أطول من مستوى الدرس: ${longSentences.length}`);
if (longSentences.length) console.log(show(longSentences, 12));

console.log(`4) دروس بعنوان مكرر داخل نفس المستوى: ${dupTitles.length}`);
if (dupTitles.length) console.log(show(dupTitles));

if (!dupIds.length && !missing.length && !longSentences.length && !dupTitles.length) console.log('\nكل شي نظيف.');
