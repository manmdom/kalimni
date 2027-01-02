'use client';
/**
 * LessonScreen — port of kalimni_new lesson() (titlebar, goals, steps+quiz,
 * words, patterns, listening, dialogue, homework, production).
 * Requires src/app/screens-a.css imported by the app shell. All props optional;
 * with no lesson it renders a greetings sample so the layout is visible.
 *
 * Props (props:any):
 *   lesson?: {id?,title?,goal?,topic?,minutes?,
 *     steps?: Array<{title,note?,examples?:Array<{en,ar}>,
 *                    quiz?:{q,opts:string[],correct:number}}>,
 *     words?: Array<{en,ar,example?}>,
 *     patterns?: Array<{en,ar,use?}>,
 *     listening?: {en,ar}, dialogue?: {lines:Array<[en,ar]>}}
 *   level?: string              level id for the titlebar (default 'A0')
 *   homework?: Array<{prompt,sentence?,options:string[],answer:string}>
 *   production?: Array<{cue,hint?,answer:string}>
 *   speak?: (text:string)=>void       play English audio for a row
 *   onComplete?: (lessonIdOrTitle:string)=>void
 *   onBack?: ()=>void                 (fallback: onTab('path'))
 *   onTab?: (id:string)=>void
 *   onPdf?: (lessonIdOrTitle:string)=>void   PDF button (hidden if absent)
 *   onAnswer?: (ok:boolean,text:string)=>void  quiz/homework/production result
 */
import {useState} from 'react';
import {BASE} from '../../../app/base';

const SAMPLE = {
  title: 'أهلاً وسهلاً: التحيات',
  goal: 'تتعلم تحيّي الناس وترد عليهم بالإنجليزي',
  topic: 'التحيات والردود الشائعة',
  minutes: 10,
  steps: [{
    title: 'قول مرحبا',
    note: 'Hello رسمية شوية، وHi أخف بين الصحاب.',
    examples: [
      {en: 'Hello!', ar: 'مرحبا!'},
      {en: 'How are you?', ar: 'شن فيك؟ / كيف حالك؟'},
      {en: "I'm fine, thank you.", ar: 'أنا تمام، شكراً ليك.'},
    ],
    quiz: {q: 'شن معنى How are you؟', opts: ['شن فيك؟', 'شن اسمك؟', 'من وين انت؟'], correct: 0},
  }],
  words: [{en: 'hello', ar: 'مرحبا', example: 'Hello, Sara!'}],
  patterns: [{en: "I'm from Libya.", ar: 'أنا من ليبيا.', use: 'قول من وين انت'}],
  listening: {en: 'Hello! How are you today?', ar: 'مرحبا! شن فيك اليوم؟'},
  dialogue: {lines: [['Hi! How are you?', 'أهلاً! شن فيك؟'], ["I'm fine, thanks.", 'تمام، شكراً.']]},
};

export default function LessonScreen(props: any) {
  const p = props || {};
  const ls = p.lesson || SAMPLE;
  const level = p.level || 'A0';
  const lessonKey = ls.id || ls.title || '';
  const homework = Array.isArray(p.homework) ? p.homework : [];
  const production = Array.isArray(p.production) ? p.production : [];
  const speak = typeof p.speak === 'function' ? p.speak : () => {};
  const onTab = typeof p.onTab === 'function' ? p.onTab : () => {};
  const onBack = typeof p.onBack === 'function' ? p.onBack : () => onTab('path');
  const onComplete = typeof p.onComplete === 'function' ? p.onComplete : () => onTab('path');
  const [picked, setPicked] = useState<any>({});
  const [prod, setProd] = useState<any>({});
  const [prodFeed, setProdFeed] = useState<any>({});

  const answer = (key: string, ok: boolean, text: string) => {
    setPicked((s: any) => ({...s, [key]: ok}));
    if (typeof p.onAnswer === 'function') p.onAnswer(ok, text);
  };
  const feed = (key: string) =>
    key in picked ? (
      <div className={'kn-react ' + (picked[key] ? 'kn-good' : 'kn-bad')}>
        <img src={BASE + '/mascot/hero-flags.webp'} alt="" />
        <p>{picked[key] ? 'صح عليك! أحسنت.' : 'مش صح، ما عليش — جرّب مرة ثانية.'}</p>
      </div>
    ) : <div className="kn-feed" />;

  const exRow = (e: any, key: any) => (
    <div className="kn-ex" key={key}>
      <div>
        <div className="kn-en">{e.en}</div>
        <div className="kn-ar">{e.ar}</div>
      </div>
      <button className="kn-speak" aria-label="اسمع" onClick={() => speak(e.en)}>▶</button>
    </div>
  );

  const opts = (key: string, options: string[], isCorrect: (o: string, i: number) => boolean) => (
    <>
      <div className="kn-opts">
        {options.map((o, i) => (
          <button
            key={i}
            className={'kn-opt' + (picked[key + ':' + i] === true ? ' kn-good' : picked[key + ':' + i] === false ? ' kn-bad' : '')}
            onClick={() => { answer(key, isCorrect(o, i), o); setPicked((s: any) => ({...s, [key + ':' + i]: isCorrect(o, i)})); }}
          >
            {o}
          </button>
        ))}
      </div>
      {feed(key)}
    </>
  );

  return (
    <div className="kn-screen">
      <section>
        <div className="kn-wrap kn-wrap-narrow">
          <button className="kn-btn kn-ghost kn-small" onClick={onBack}>‹ رجوع للمسار</button>
          <br /><br />
          <div className="kn-lesson-titlebar" dir="ltr">{level} · {ls.title}</div>
          <div className="kn-lesson-tabs">
            <span className="kn-on">الدرس</span><span>التمارين</span><span>الأنشطة الإضافية</span>
          </div>

          <div className="kn-info-grid">
            <div className="kn-card kn-goals" style={{margin: 0}}>
              <h3>⭐ أهداف الدرس</h3>
              <ul style={{padding: 0}}>
                {ls.goal && <li>{ls.goal}</li>}
                <li>{ls.minutes || 10} دقائق شرح بالليبي مع صوت لكل جملة</li>
                <li>أجب على الأسئلة والواجب في آخر الدرس</li>
              </ul>
              <button className="kn-btn" onClick={() => onComplete(lessonKey)}>✓ أكمل الدرس +10 XP</button>{' '}
              {typeof p.onPdf === 'function' && (
                <button className="kn-btn kn-ghost" onClick={() => p.onPdf(lessonKey)}>PDF الدرس</button>
              )}
            </div>
            <div className="kn-banner" style={{margin: 0}}>
              <img className="kn-deer" src={BASE + '/mascot/hero-flags.webp'} alt="غزال الرنة" />
              <div>
                <h3 style={{color: '#3d2fb8'}}>درس اليوم</h3>
                <p>{ls.topic || ls.goal || ''}</p>
              </div>
            </div>
          </div>

          {(ls.steps || []).map((s: any, si: number) => (
            <div className="kn-card" key={si}>
              <h3>{si + 1}. {s.title}</h3>
              {(s.examples || []).map((e: any, i: number) => exRow(e, i))}
              {s.note && <p className="kn-ar">{s.note}</p>}
              {s.quiz && (
                <>
                  <p><b>{s.quiz.q}</b></p>
                  {opts('q' + si, s.quiz.opts || [], (_o, i) => i === s.quiz.correct)}
                </>
              )}
            </div>
          ))}

          {!!(ls.words && ls.words.length) && (
            <div className="kn-card">
              <h3>كلمات الدرس</h3>
              {ls.words.map((w: any, i: number) =>
                exRow({en: w.en, ar: w.ar + (w.example ? ' — ' + w.example : '')}, i))}
            </div>
          )}

          {!!(ls.patterns && ls.patterns.length) && (
            <div className="kn-card">
              <h3>أنماط جاهزة</h3>
              {ls.patterns.map((pt: any, i: number) =>
                exRow({en: pt.en, ar: pt.ar + (pt.use ? ' · ' + pt.use : '')}, i))}
            </div>
          )}

          {ls.listening && (
            <div className="kn-card"><h3>الاستماع</h3>{exRow(ls.listening, 'listen')}</div>
          )}

          {!!(ls.dialogue && ls.dialogue.lines && ls.dialogue.lines.length) && (
            <div className="kn-card">
              <h3>الحوار</h3>
              {ls.dialogue.lines.map((line: any, i: number) =>
                exRow({en: line[0], ar: line[1] || ''}, i))}
            </div>
          )}

          {!!homework.length && (
            <div className="kn-card">
              <h3>الواجب</h3>
              {homework.map((h: any, hi: number) => (
                <div key={hi}>
                  <p>
                    <b>{h.prompt}</b>
                    {h.sentence && <> <span className="kn-en">{h.sentence}</span></>}
                  </p>
                  {opts('hw' + hi, h.options || [], (o) => o === h.answer)}
                </div>
              ))}
            </div>
          )}

          {!!production.length && (
            <div className="kn-card">
              <h3>أنتج بنفسك</h3>
              {production.map((pr: any, pi: number) => (
                <div key={pi}>
                  <p><b>{pr.cue}</b> <span className="kn-ar">{pr.hint || ''}</span></p>
                  <input
                    className="kn-input kn-ltr"
                    placeholder="اكتب بالإنجليزي"
                    value={prod[pi] || ''}
                    onChange={(e) => setProd((s: any) => ({...s, [pi]: e.target.value}))}
                  />{' '}
                  <button
                    className="kn-btn kn-small"
                    onClick={() => {
                      const norm = (t: string) => String(t || '').trim().toLowerCase().replace(/[.!?]+$/, '');
                      const ok = norm(prod[pi]) === norm(pr.answer);
                      setProdFeed((s: any) => ({...s, [pi]: ok}));
                      if (typeof p.onAnswer === 'function') p.onAnswer(ok, prod[pi] || '');
                    }}
                  >
                    تحقق
                  </button>
                  {pi in prodFeed ? (
                    <div className={'kn-react ' + (prodFeed[pi] ? 'kn-good' : 'kn-bad')}>
                      <img src={BASE + '/mascot/hero-flags.webp'} alt="" />
                      <p>{prodFeed[pi] ? 'صح عليك! كتبتها صح.' : `مش صح، قارنها بالإجابة وجرّب مرة ثانية: ${pr.answer}`}</p>
                    </div>
                  ) : <div className="kn-feed" />}
                </div>
              ))}
            </div>
          )}

          <button className="kn-btn kn-mint" onClick={() => onComplete(lessonKey)}>
            أكملت الدرس +10 XP
          </button>
        </div>
      </section>
    </div>
  );
}
