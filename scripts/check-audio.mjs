// Fails the build when a sound the app can play has no audio file, or the file is too small
// to be real speech. The 2.0.26 site went out with every mp3 missing because the export was
// published without the audio/ folder, so this gate checks both sides:
//   - every text the app speaks has audio/<slug>.mp3 of at least MIN_BYTES;
//   - a deploy directory (--deploy DIR, used by publish.sh) really carries audio/ with the
//     same number of files, none of them truncated.
//
// Usage: node scripts/check-audio.mjs [--deploy DIR]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO = path.join(root, 'audio');
const MIN_BYTES = 1024;

// same scheme as audioSlug() in src/app/app-view.tsx
function slug(text) {
  let h = 2166136261;
  for (const b of new TextEncoder().encode(text)) {
    h ^= b;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

// One find call, not one stat per file: statSync costs ~20ms a file on a network volume,
// which turns a 6.5k-file check into minutes.
function sizes(dir) {
  const out = new Map();
  let raw = '';
  try {
    raw = execFileSync('find', [dir, '-maxdepth', '1', '-type', 'f', '-name', '*.mp3', '-printf', '%s\t%f\n'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch { return out; }
  for (const line of raw.split('\n')) {
    if (!line) continue;
    const tab = line.indexOf('\t');
    out.set(line.slice(tab + 1), Number(line.slice(0, tab)));
  }
  return out;
}

// every English string the app hands to speak()/playOne()/speakSeq()
function requiredTexts() {
  const texts = new Map();
  const add = (t, src) => {
    if (typeof t !== 'string') return;
    const s = t.trim();
    if (!s || s.includes('{{')) return; // placeholders are filled at runtime
    if (!texts.has(s)) texts.set(s, src);
  };
  const levelsDir = path.join(root, 'content', 'levels');
  for (const name of fs.readdirSync(levelsDir).filter((n) => n.endsWith('.json')).sort()) {
    const lv = read(path.join(levelsDir, name));
    for (const lesson of lv.lessons || []) {
      const src = `lesson "${lesson.title}" (${name})`;
      for (const step of lesson.steps || []) for (const ex of step.examples || []) add(ex.en, src);
      add(lesson.listening?.en, src);
      for (const line of lesson.dialogue?.lines || []) add(Array.isArray(line) ? line[0] : line?.en, src);
      for (const w of lesson.words || []) { add(w.en, src); add(w.example, src); }
      for (const p of lesson.patterns || []) add(p.en, src);
      for (const p of lesson.production || []) add(p.word, src);
    }
  }
  const situations = read(path.join(root, 'src', 'lib', 'kalimni', 'situations.json'));
  for (const s of situations) {
    const src = `situation "${s.title}" (${s.id})`;
    for (const w of s.words || []) { add(w.en, src); add(w.ex, src); }
    for (const x of s.sentences || []) add(x.en, src);
    for (const line of s.dialogue || []) add(Array.isArray(line) ? line[0] : line?.en, src);
  }
  return texts;
}

const problems = [];
const notes = [];

const audioFiles = sizes(AUDIO);
if (!fs.existsSync(AUDIO)) problems.push('audio/ is missing at the repo root');
else {
  const files = [...audioFiles.keys()];
  const small = files.filter((n) => audioFiles.get(n) < MIN_BYTES);
  if (small.length) problems.push(`${small.length} mp3 in audio/ is under ${MIN_BYTES} bytes (e.g. ${small.slice(0, 5).join(', ')})`);
  const texts = requiredTexts();
  const missing = [...texts].filter(([t]) => (audioFiles.get(slug(t) + '.mp3') || 0) < MIN_BYTES);
  if (missing.length) {
    problems.push(`${missing.length} of ${texts.size} spoken texts have no usable audio`);
    for (const [t, src] of missing.slice(0, 10)) notes.push(`  - "${t.slice(0, 60)}" from ${src}`);
  }
  notes.push(`audio/: ${files.length} mp3 · ${texts.size} spoken texts · ${texts.size - missing.length} covered`);
}

// a deploy directory is what GitHub Pages serves: it must carry the same audio/
const i = process.argv.indexOf('--deploy');
if (i > 0) {
  const dir = path.resolve(process.argv[i + 1] || '');
  const dep = path.join(dir, 'audio');
  if (!dir || !fs.existsSync(dir)) problems.push(`--deploy directory does not exist: ${dir}`);
  else if (!fs.existsSync(dep)) problems.push(`deploy directory ${dir} has no audio/ folder - every sound would 404`);
  else {
    const src = [...audioFiles.keys()];
    const depFiles = sizes(dep);
    const out = [...depFiles.keys()];
    if (src.length !== out.length) problems.push(`deploy audio/ has ${out.length} mp3 but audio/ has ${src.length}`);
    const gone = src.filter((n) => !depFiles.has(n));
    if (gone.length) problems.push(`deploy audio/ is missing ${gone.length} files (e.g. ${gone.slice(0, 5).join(', ')})`);
    const small = out.filter((n) => depFiles.get(n) < MIN_BYTES);
    if (small.length) problems.push(`deploy audio/ has ${small.length} mp3 under ${MIN_BYTES} bytes (e.g. ${small.slice(0, 5).join(', ')})`);
    notes.push(`deploy ${dir}: ${out.length} mp3`);
  }
}

for (const n of notes) console.log(n);
if (problems.length) {
  console.error('CHECK-AUDIO FAIL:');
  for (const p of problems) console.error('  ' + p);
  process.exit(1);
}
console.log('check-audio: ok');
