// Builds the compact content index that the Cloudflare Worker ships inside its
// system prompt, and writes it between the INDEX markers in worker/kalimni-ai.js.
// Run after the curriculum or vocabulary changes: node scripts/build-ai-index.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const levelsDir = path.join(root, 'content', 'levels');
const files = fs.readdirSync(levelsDir).filter((f) => f.endsWith('.json')).sort();

const lines = [];
lines.push('كَلِّمْني — المحتوى اللي في التطبيق');
lines.push('أقسام التطبيق: مسار التعلّم، المفردات، الأنماط، الاستماع، المحادثة، مكتبة الفيديو، تحديد المستوى، الإنجازات والشهادات، دروس PDF.');

for (const f of files) {
  const lv = JSON.parse(fs.readFileSync(path.join(levelsDir, f), 'utf8'));
  lines.push('');
  lines.push(`${lv.id} ${lv.name}: ` + lv.lessons.map((l) => l.title).join(' · '));
}

// Dialogue situations and vocabulary live in TS data files; read the titles only.
try {
  const curriculum = fs.readFileSync(path.join(root, 'src', 'app', 'curriculum.ts'), 'utf8');
  const titles = [];
  const re = /\["([^"]+)","(A0|A1|A2|B1|B2|C1)","([^"]*)"/g;
  let m;
  while ((m = re.exec(curriculum))) titles.push(`${m[1]} (${m[2]})`);
  if (titles.length) {
    lines.push('');
    lines.push(`مواقف المحادثة: ${titles.join(' · ')}`);
  }
} catch {}

try {
  const vocab = fs.readFileSync(path.join(root, 'src', 'app', 'vocabulary.ts'), 'utf8');
  const count = (vocab.match(/"en"\s*:/g) || []).length;
  if (count) {
    lines.push('');
    lines.push(`المفردات: ${count} كلمة.`);
  }
} catch {}

const index = lines.join('\n');
const workerPath = path.join(root, 'worker', 'kalimni-ai.js');
const worker = fs.readFileSync(workerPath, 'utf8');
const next = worker.replace(
  /\/\*INDEX:START\*\/[\s\S]*?\/\*INDEX:END\*\//,
  `/*INDEX:START*/\nconst CONTENT_INDEX = ${JSON.stringify(index)};\n/*INDEX:END*/`
);
if (next === worker && !worker.includes('const CONTENT_INDEX = "')) {
  console.error('index markers not found');
  process.exit(1);
}
fs.writeFileSync(workerPath, next);
console.log(`content index: ${index.length} chars, ${lines.length} lines`);
