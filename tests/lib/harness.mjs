// Shared harness for the browser review tests.
// Serves the exported site, drives headless Chrome over CDP, and gives the
// tests real keyboard input (CDP Input events move focus; DOM events do not).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const TYPES = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.ico': 'image/x-icon', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.pdf': 'application/pdf' };

let portSeed = 3200 + Math.floor(Math.random() * 400);

export async function start({ root = 'out', outDir = 'tests/artifacts', headless = true, chromeArgs = [], profile: profileIn = null, keepProfile = false } = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const port = portSeed++;
  const server = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split('?')[0]);
    if (u.startsWith('/kalimni')) u = u.slice(8) || '/';
    if (u.endsWith('/')) u += 'index.html';
    let f = path.join(root, u);
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
    if (!fs.existsSync(f) && fs.existsSync(path.join(f, 'index.html'))) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(port, r));

  const profile = profileIn || `/tmp/kalimni-test-${port}`;
  if (!profileIn) fs.rmSync(profile, { recursive: true, force: true });
  const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${port + 100}`, `--user-data-dir=${profile}`, '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-dev-shm-usage', '--window-size=390,844', ...chromeArgs, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  chrome.stderr.on('data', (d) => { stderr += d; });

  const listUrl = `http://127.0.0.1:${port + 100}/json/list`;
  let targets = null;
  for (let i = 0; i < 80 && !targets; i += 1) {
    try { const r = await fetch(listUrl); if (r.ok) targets = await r.json(); } catch {}
    if (!targets) await new Promise((r) => setTimeout(r, 250));
  }
  if (!targets) throw new Error('chrome did not start: ' + stderr.slice(-300));
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('websocket failed')); });

  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300));
    return r.result.value;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, screenWidth: 390, screenHeight: 844 });

  const KEYS = {
    Tab: { code: 'Tab', windowsVirtualKeyCode: 9 },
    Enter: { code: 'Enter', windowsVirtualKeyCode: 13 },
    Escape: { code: 'Escape', windowsVirtualKeyCode: 27 },
    ' ': { code: 'Space', windowsVirtualKeyCode: 32 },
    ArrowDown: { code: 'ArrowDown', windowsVirtualKeyCode: 40 },
    ArrowUp: { code: 'ArrowUp', windowsVirtualKeyCode: 38 },
  };

  const press = async (key, { shift = false } = {}) => {
    const k = KEYS[key] ?? { code: key, windowsVirtualKeyCode: key.charCodeAt(0) };
    const base = { key, code: k.code, windowsVirtualKeyCode: k.windowsVirtualKeyCode, nativeVirtualKeyCode: k.windowsVirtualKeyCode, modifiers: shift ? 8 : 0 };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: key === 'Enter' ? '\r' : undefined });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await sleep(35);
  };
  const typeText = async (text) => { await send('Input.insertText', { text }); await sleep(120); };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    const file = path.join(outDir, name);
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    return file;
  };
  const open = async (url, wait = 3000) => { await send('Page.navigate', { url }); await sleep(wait); };
  const focus = () => evaluate(`(()=>{const el=document.activeElement;if(!el||el===document.body)return {tag:'body',text:'',cls:'',label:''};return {tag:el.tagName.toLowerCase(),text:(el.textContent||'').replace(/\\s+/g,' ').trim().slice(0,70),cls:typeof el.className==='string'?el.className:'',label:el.getAttribute('aria-label')||''}})()`);
  const tabTo = async (matcher, max = 90) => {
    for (let i = 0; i < max; i += 1) {
      const f = await focus();
      if (matcher(f)) return f;
      await press('Tab');
    }
    return null;
  };
  const close = async () => {
    try { ws.close(); } catch {}
    chrome.kill();
    if (!keepProfile && profileIn) { /* keep the profile for the next run */ }
    server.close();
  };

  return { port, send, evaluate, sleep, press, typeText, shot, open, focus, tabTo, close, url: (p = '/') => `http://localhost:${port}/kalimni${p}` };
}

export function fail(message, details) {
  const error = new Error(message);
  error.details = details;
  throw error;
}
