// Fails the build if any inline <script> in the exported HTML does not parse, or if the
// CSS splash fallback has gone missing.
//
// Why: on 22 Dec 2026 one inline boot script in index.html had a real newline inside a string
// literal (`join('\n')` written inside a template literal in src/app/layout.tsx). That is a
// SyntaxError, so the whole script never ran, the splash never hid and the error fallback never
// registered. A parse-only check on every inline script of every page makes that class of
// error impossible to ship again.
//
// Run after `next build && node scripts/pwa.mjs` (see package.json "build").
//   node scripts/check-inline-scripts.mjs            # checks ./out
//   node scripts/check-inline-scripts.mjs <dir>      # checks any exported copy (e.g. live files)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.resolve(process.argv[2] || path.join(root, 'out'));

if (!fs.existsSync(dir)) {
  console.error(`[check-inline] ${dir} missing - run the build first`);
  process.exit(1);
}

const walk = (d, out = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
};

const files = walk(dir);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const cssFiles = files.filter((f) => f.endsWith('.css'));

if (!htmlFiles.length) {
  console.error(`[check-inline] no .html files under ${dir}`);
  process.exit(1);
}

const JS_TYPES = new Set(['', 'text/javascript', 'application/javascript', 'text/ecmascript', 'application/ecmascript', 'module']);

const checkModule = (code) => {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'inline-')), 'snippet.mjs');
  fs.writeFileSync(tmp, code);
  try {
    execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' });
    return null;
  } catch (err) {
    const msg = String(err.stderr || err.message || 'parse error').trim();
    return msg.split('\n').filter((l) => l.trim()).slice(0, 4).join(' | ');
  } finally {
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  }
};

const problems = [];
let checked = 0;

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(dir, file);
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  let index = 0;
  while ((m = re.exec(html))) {
    index++;
    const attrs = m[1] || '';
    const code = m[2] || '';
    if (/\bsrc\s*=/i.test(attrs)) continue; // external file: not inline, not our business here
    const typeMatch = attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i);
    const type = (typeMatch ? typeMatch[1] : '').toLowerCase();
    if (!JS_TYPES.has(type)) {
      if (type === 'application/ld+json') {
        try {
          JSON.parse(code);
        } catch (err) {
          problems.push({ file: rel, index, type, error: `invalid JSON-LD: ${err.message}` });
        }
      }
      continue; // templates, importmaps etc. are not scripts to parse
    }
    if (!code.trim()) continue;
    const startLine = html.slice(0, m.index).split('\n').length + (m[0].slice(0, m[0].indexOf('>') + 1).split('\n').length - 1);
    checked++;
    let error = null;
    if (type === 'module') {
      error = checkModule(code);
    } else {
      try {
        // parse only, never run: exactly what the browser does before executing an inline script
        new vm.Script(code, { filename: `${rel}#inline-script-${index}` });
      } catch (err) {
        error = `${err.name}: ${err.message}`;
      }
    }
    if (error) problems.push({ file: rel, index, type: type || 'classic', line: startLine, error });
  }
}

// The CSS splash fallback is the other half of the fix: if the animation is gone, a future
// script error can cover the app again. Require it in the built CSS.
const css = cssFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const needsFallback = htmlFiles.some((f) => fs.readFileSync(f, 'utf8').includes('id="launch"'));
if (needsFallback) {
  if (!css.includes('launchAutoHide')) {
    problems.push({ file: 'built CSS', error: 'splash fallback missing: @keyframes launchAutoHide not found in any built stylesheet' });
  }
  if (!/pointer-events\s*:\s*none/.test(css)) {
    problems.push({ file: 'built CSS', error: 'splash fallback missing: no pointer-events:none rule, so a hidden splash could still swallow taps' });
  }
}

if (problems.length) {
  console.error(`[check-inline] FAILED: ${problems.length} problem(s) in ${path.relative(root, dir) || dir}`);
  for (const p of problems) {
    const where = p.line ? `${p.file}:${p.line} (inline script #${p.index}, ${p.type})` : p.file;
    console.error(`  - ${where}\n    ${p.error}`);
  }
  process.exit(1);
}

console.log(`[check-inline] ok: ${checked} inline script(s) parse across ${htmlFiles.length} page(s); splash fallback present`);
