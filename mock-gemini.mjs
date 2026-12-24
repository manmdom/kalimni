// Local stand-in for the Gemini endpoint: proves the client sends the right
// request (path, key header, responseSchema) and parses a real envelope.
import http from 'node:http';
import fs from 'node:fs';

const log = [];
const LESSON = {
  title: 'في المطار',
  words: [{ en: 'boarding pass', ar: 'بطاقة الصعود', said: 'بوردنغ باس', ex: 'Here is my boarding pass.', exAr: 'هذي بطاقة الصعود متاعي.' }],
  sentences: [{ en: 'Where is gate 12?', ar: 'وين البوابة 12؟' }],
  dialogue: [{ who: 'You', en: 'My bag is missing.', ar: 'شنطتي ضايعة.' }],
  tip: 'خلي بطاقة الصعود في يدك.',
};
const HANG = { reply: 'Hey! What can I get you?', replyAr: 'هلا! شنو نعطيك؟', phrases: [{ en: 'What can I get you?', ar: 'شنو نعطيك؟' }], hint: 'قول شنو تحب تشرب.' };

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type, x-goog-api-key',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    });
    res.end();
    return;
  }
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const entry = {
      method: req.method,
      url: req.url,
      key: req.headers['x-goog-api-key'] || null,
      contentType: req.headers['content-type'],
      bodyLen: body.length,
      hasImage: body.includes('inline_data'),
      hasSchema: body.includes('responseSchema'),
      hasThinkingOff: body.includes('"thinkingBudget":0'),
      promptHead: body.slice(0, 160),
    };
    log.push(entry);
    fs.writeFileSync('/tmp/mock-log.json', JSON.stringify(log, null, 2));
    const isHang = body.includes('conversation with a Libyan');
    const payload = { candidates: [{ content: { parts: [{ text: JSON.stringify(isHang ? HANG : LESSON) }] }, finishReason: 'STOP' }] };
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(payload));
  });
});
server.listen(3113, '127.0.0.1', () => console.log('mock gemini on 3113'));
