// Runs worker/kalimni-ai.js locally on Node (same Request/Response API) so the
// app can be exercised end to end before anything is deployed.
import http from 'node:http';
import worker from './worker/kalimni-ai.js';

const env = {
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || 'test-key',
  GEMINI_BASE: process.env.GEMINI_BASE || 'http://127.0.0.1:3113/v1beta',
  ALLOWED_ORIGIN: '*',
  MODEL: process.env.MODEL || 'gemini-3.5-flash-lite',
};

const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  const request = new Request('http://127.0.0.1:3115/', {
    method: req.method,
    headers: req.headers,
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
  });
  const out = await worker.fetch(request, env);
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
});

server.listen(3115, '127.0.0.1', () => console.log('kalimni worker on 3115'));
