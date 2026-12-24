// Stand-in Gemini upstream for local testing of the كَلِّمْني worker.
// Answers in the same envelope shape Gemini returns, honouring responseSchema.
import http from 'node:http';
import fs from 'node:fs';

const log = [];

const LESSON = {
  isRefusal: false,
  refusalMessage: '',
  lessonTitle: '',
  lessonLevel: '',
  title: 'في المطار',
  words: [
    { en: 'boarding pass', ar: 'بطاقة الصعود', said: 'بوردنغ باس', ex: 'Here is my boarding pass.', exAr: 'هذي بطاقة الصعود متاعي.' },
    { en: 'luggage', ar: 'الشنطة', said: 'لَغِج', ex: 'My luggage is missing.', exAr: 'شنطتي ضايعة.' },
    { en: 'gate', ar: 'البوابة', said: 'قيت', ex: 'Which gate is it?', exAr: 'أنا بوابة؟' },
    { en: 'delayed', ar: 'متأخرة', said: 'دِلَيد', ex: 'The flight is delayed.', exAr: 'الطيارة متأخرة.' },
    { en: 'customs', ar: 'الجمارك', said: 'كَستَمز', ex: 'I have nothing to declare.', exAr: 'ما عنديش شي نصرّح بيه.' },
    { en: 'aisle seat', ar: 'كرسي على الممر', said: 'آيل سيت', ex: 'Can I have an aisle seat?', exAr: 'نقدر ناخد كرسي على الممر؟' },
  ],
  sentences: [
    { en: 'Excuse me, where is gate 12?', ar: 'سامحني، وين البوابة 12؟' },
    { en: "My bag didn't arrive.", ar: 'شنطتي ما وصلتش.' },
    { en: "I'm here on holiday.", ar: 'أنا هنا في عطلة.' },
    { en: 'Could you say that again, please?', ar: 'تقدر تعاودها شوية؟' },
    { en: 'What time does boarding start?', ar: 'وقتاش يبدا الصعود؟' },
  ],
  dialogue: [
    { who: 'You', en: 'Excuse me, my bag is missing.', ar: 'سامحني، شنطتي ضايعة.' },
    { who: 'Officer', en: "What's your flight number?", ar: 'شنو رقم رحلتك؟' },
    { who: 'You', en: 'It is TK 624 from Istanbul.', ar: 'TK 624 من اسطنبول.' },
    { who: 'Officer', en: "Wait here, I'll check.", ar: 'استنى هنا، نتحقق.' },
  ],
  tip: 'في المطارات الأجنبية يطلبو بطاقة الصعود أكثر من مرة، خليها في يدك مش في الشنطة.',
};

const CAM = {
  isRefusal: false,
  refusalMessage: '',
  lessonTitle: '',
  lessonLevel: '',
  word: 'coffee cup',
  ar: 'كوب قهوة',
  said: 'كوفي كاب',
  kind: 'اسم',
  ex: 'Can I get a coffee cup with a lid?',
  exAr: 'نقدر ناخد كوب قهوة بغطا؟',
  more: [
    { en: 'mug', ar: 'كوب كبير' },
    { en: 'saucer', ar: 'صحن الكوب' },
  ],
};

const HANG = [
  { isRefusal: false, reply: 'Hey there! What can I get for you today?', replyAr: 'هلا بيك! شنو نحضّرلك اليوم؟', phrases: [{ en: 'Hey there', ar: 'هلا بيك' }, { en: 'What can I get for you?', ar: 'شنو نعطيك؟' }], hint: 'قول شنو تحب تشرب، وابدأ بـ «Can I get» — تقدر تكتبها بالإنجليزي.' },
  { isRefusal: false, reply: 'Sure thing! For here or to go?', replyAr: 'أكيد! هنا ولا تاخده معاك؟', phrases: [{ en: 'Sure thing', ar: 'أكيد، بكل سرور' }, { en: 'For here or to go?', ar: 'هنا ولا سفري؟' }], hint: 'لو تحب تقعد في المقهى قول «For here».' },
  { isRefusal: false, reply: 'You got it. Extra hot it is — anything to eat with that?', replyAr: 'تمام، حار زيادة — تحب تاكل شي معاه؟', phrases: [{ en: 'You got it', ar: 'تمام، على راسي' }, { en: 'Extra hot', ar: 'حار زيادة' }, { en: 'Anything to eat with that?', ar: 'تحب شي تاكل معاه؟' }], hint: 'تقدر تقول «No thanks, just the coffee».' },
];

const REFUSAL = {
  isRefusal: true,
  refusalMessage: 'هذا مش موجود في كَلِّمْني — أنا نساعدك بس في الإنجليزي والدروس اللي في التطبيق. أقرب درس لك: «الأوامر والطلبات في الصف» (A0).',
  lessonTitle: 'الأوامر والطلبات في الصف',
  lessonLevel: 'A0',
  offTopic: true,
  offTopicNote: 'هذا برّا الدرس.',
  title: '', word: '', ar: '', said: '', kind: '', ex: '', exAr: '', tip: '', refusal: '',
  words: [], sentences: [], dialogue: [], more: [], phrases: [], reply: '', replyAr: '', hint: '',
};

const OFF_TOPIC = /كود|برمجة|سياسة|انتخابات|دولار|سعر البيتكوين|تشخيص|دوا|قانون|من هو الرئيس|python|javascript/i;

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    let parsed = {};
    try {
      parsed = JSON.parse(body);
    } catch {}
    const sys = ((parsed.systemInstruction && parsed.systemInstruction.parts) || []).map((p) => p.text).join('\n');
    const userParts = ((parsed.contents && parsed.contents[0] && parsed.contents[0].parts) || []);
    const userText = userParts.filter((p) => p.text).map((p) => p.text).join('\n');
    const hasImage = userParts.some((p) => p.inline_data);

    const tool = /build a micro English lesson/.test(sys) ? 'lesson' : /photographed something/.test(sys) ? 'cam' : 'hang';
    const offTopic = OFF_TOPIC.test(userText);

    log.push({
      tool,
      hasImage,
      offTopic,
      schema: !!parsed.generationConfig?.responseSchema,
      thinking: parsed.generationConfig?.thinkingConfig?.thinkingBudget,
      sysLen: sys.length,
      hasIndex: sys.includes('مسار التعلّم'),
      hasScope: /Scope lock/.test(sys),
      model: req.url,
      keyHeader: req.headers['x-goog-api-key'],
      userText: userText.slice(0, 120),
    });
    fs.writeFileSync('/tmp/worker-log.json', JSON.stringify(log, null, 2));

    let payload;
    if (offTopic) payload = REFUSAL;
    else if (tool === 'lesson') payload = LESSON;
    else if (tool === 'cam') payload = CAM;
    else {
      const turns = (userText.match(/LEARNER:/g) || []).length;
      payload = HANG[Math.min(turns, HANG.length - 1)];
    }

    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] }, finishReason: 'STOP' }] }));
  });
});

server.listen(3113, '127.0.0.1', () => console.log('mock gemini 3113'));
