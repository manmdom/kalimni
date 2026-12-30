// Counts every number the site shows straight from the content that ships.
// Writes content/generated/facts.json; the UI reads it, so no count is typed by hand.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const countFiles = (dir, ext) => {
  const d = path.join(root, dir);
  if (!fs.existsSync(d)) return 0;
  let n = 0;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) n += countFiles(path.join(dir, e.name), ext);
    else if (e.name.toLowerCase().endsWith(ext)) n += 1;
  }
  return n;
};

const levelFiles = fs.readdirSync(path.join(root, 'content', 'levels')).filter((f) => f.endsWith('.json')).sort();
let lessons = 0;
for (const f of levelFiles) lessons += (json(path.join('content', 'levels', f)).lessons || []).length;

const situations = json('src/lib/kalimni/situations.json').length;
const clips = countFiles('audio', '.mp3') + countFiles('podcast', '.mp3');

// dialogueScenarios: one entry per lesson, counted from the source array literal.
const cur = read('src/app/curriculum.ts');
const at = cur.indexOf('dialogueScenarios');
const end = cur.indexOf(']];', at);
const seg = end > 0 ? cur.slice(at, end) : '';
const dialogues = (seg.match(/\["/g) || []).length;

const facts = { levels: levelFiles.length, lessons, situations, dialogues, clips };
fs.mkdirSync(path.join(root, 'content', 'generated'), { recursive: true });
fs.writeFileSync(path.join(root, 'content', 'generated', 'facts.json'), JSON.stringify(facts, null, 2) + '\n');
console.log('facts:', JSON.stringify(facts));
