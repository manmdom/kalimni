'use client';
// Preparatory section (grades 7/8/9, 188 lessons). Curriculum structure and
// English content come from the preview-prep-site branch; every Arabic
// explanation/instruction/meaning is hand-written in Libyan dialect.
// Progress is stored additively under 'kalimni:prep' — existing learner
// progress keys are never read or overwritten here.
import { useEffect, useState } from 'react';
import { PREP } from '../../app/prep-data';
import { react } from './feedback';
import { BASE } from '../../app/base';

const KEY = 'kalimni:prep';
const loadDone = (): string[] => {
  try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); return Array.isArray(d.done) ? d.done : []; }
  catch { return []; }
};

export function PrepSection({ speak, onAward }: { speak: (t: string) => void; onAward?: () => void }) {
  const [gradeId, setGradeId] = useState('prep1');
  const [lesson, setLesson] = useState<any>(null);
  const [done, setDone] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [showAnswers, setShowAnswers] = useState(false);
  useEffect(() => { setDone(loadDone()); }, []);

  const grade = PREP.grades.find((g: any) => g.id === gradeId) || PREP.grades[0];
  const total = (g: any) => g.units.reduce((a: number, u: any) => a + u.lessons.length, 0);
  const doneIn = (g: any) => g.units.reduce((a: number, u: any) =>
    a + u.lessons.filter((l: any) => done.includes(l.id)).length, 0);

  const complete = (id: string) => {
    if (done.includes(id)) return;
    const next = [...done, id]; setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify({ done: next })); } catch {}
    react('complete'); if (onAward) onAward();
  };

  if (lesson) {
    const l = lesson;
    return <div>
      <button className="text-button" onClick={() => { setLesson(null); setAnswers({}); setShowAnswers(false); }}>
        ← رجوع لدروس {grade.title_ar}
      </button>
      <div className="page-heading" style={{ marginTop: 10 }}>
        <h1>{l.code} · <span dir="ltr">{l.title_en}</span></h1>
        <p>{l.title_ar}</p>
      </div>

      {!!(l.images || []).length && <div className="rd-panel" style={{ marginBottom: 16 }}>
        <h2>صفحات الكتاب</h2>
        {l.images.map((im: any, i: number) => <figure key={i} style={{ margin: '0 0 14px' }}>
          <img src={BASE + '/assets/prep/' + im.path} alt={im.caption || ''}
            loading="lazy" style={{ width: '100%', borderRadius: 16, border: '2px solid var(--line2)' }}
            onError={(e: any) => { const el = e.currentTarget; if (!el.dataset.fbk) { el.dataset.fbk = '1'; el.src = 'https://preview-prep.kalimni.pages.dev/assets/prep/' + im.path; } else { el.parentElement.style.display = 'none'; } }} />
          {im.caption ? <figcaption style={{ color: 'var(--muted)', fontWeight: 600, marginTop: 6 }}>{im.caption}</figcaption> : null}
        </figure>)}
      </div>}

      {!!(l.objectives || []).length && <div className="rd-panel" style={{ marginBottom: 16 }}>
        <h2>شن بنتعلمو في الدرس هذا؟</h2>
        <ul>{l.objectives.map((o: string, i: number) => <li key={i} style={{ fontWeight: 600, lineHeight: 1.9 }}>{o}</li>)}</ul>
      </div>}

      {!!(l.vocabulary || []).length && <div className="rd-panel" style={{ marginBottom: 16 }}>
        <h2>كلمات الدرس</h2>
        {l.vocabulary.map((v: any, i: number) => <div className="ex-row" key={i}>
          <div className="ex-en"><button aria-label="اسمع النطق" onClick={() => speak(v.en)}>▶</button>
            <span dir="ltr">{v.en}</span>{v.ipa ? <small dir="ltr" style={{ color: 'var(--muted)' }}>{v.ipa}</small> : null}
            <span style={{ marginInlineStart: 'auto' }}>{v.ar}</span></div>
          {v.example ? <div className="ex-ar" dir="ltr" style={{ textAlign: 'left' }}>{v.example}</div> : null}
        </div>)}
      </div>}

      {!!(l.grammar || []).length && <div className="rd-panel" style={{ marginBottom: 16 }}>
        <h2>القاعدة بالليبي</h2>
        {l.grammar.map((g: any, i: number) => <div key={i} style={{ marginBottom: 12 }}>
          <b dir="ltr">{g.point}</b>
          <p style={{ fontWeight: 600, lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>{g.explain}</p>
        </div>)}
      </div>}

      {!!(l.explain || []).length && <div className="rd-panel" style={{ marginBottom: 16 }}>
        <h2>شرح الدرس جملة جملة</h2>
        {l.explain.map((e: any, i: number) => <div className="ex-row" key={i}>
          <div className="ex-en"><button aria-label="اسمع" onClick={() => speak(e.en)}>▶</button><span dir="ltr">{e.en}</span></div>
          <div className="ex-ar">{e.ar}</div>
        </div>)}
      </div>}

      {l.reading ? <div className="rd-panel" style={{ marginBottom: 16 }}>
        <h2>نص القراية</h2>
        <p dir="ltr" style={{ textAlign: 'left', lineHeight: 1.9, fontWeight: 600, whiteSpace: 'pre-wrap' }}>{Array.isArray(l.reading) ? l.reading.join('\n\n') : l.reading}</p>
      </div> : null}

      {!!(l.quiz || []).length && <div className="rd-panel" style={{ marginBottom: 16 }}>
        <h2>جرّب روحك</h2>
        {l.quiz.map((q: any, qi: number) => {
          const picked = answers[qi];
          return <div key={qi} style={{ marginBottom: 16 }}>
            <p style={{ fontWeight: 800 }} dir="auto">{q.q_en || q.q_ar}</p>
            {q.q_ar && q.q_en ? <p style={{ color: 'var(--muted)', fontWeight: 600 }}>{q.q_ar}</p> : null}
            {(q.options || []).map((o: string) => <button key={o} dir="auto"
              className={'answer-option' + (picked ? (o === q.answer ? ' correct' : picked === o ? ' wrong' : '') : '')}
              onClick={() => { if (picked) return; setAnswers({ ...answers, [qi]: o }); react(o === q.answer ? 'correct' : 'wrong'); }}>
              {o}</button>)}
            {picked ? <p className={'quiz-why ' + (picked === q.answer ? 'ok' : 'no')}>
              {picked === q.answer ? 'صح! يعطيك الصحة. ' : 'مش صح، رد بالك. '}{q.why || ''}</p> : null}
          </div>;
        })}
      </div>}

      {!!((l.course || []).length || (l.workbook || []).length) && <div className="rd-panel" style={{ marginBottom: 16 }}>
        <h2>حلول كتاب الحصة والواجب</h2>
        <button className="primary-btn" onClick={() => setShowAnswers(!showAnswers)}>
          {showAnswers ? 'سكّر الحلول' : 'شوف الحلول بعد ما تحل بروحك'}
        </button>
        {showAnswers && <div style={{ marginTop: 14 }}>
          {(l.course || []).map((c: any, i: number) => <div key={'c' + i} style={{ marginBottom: 10 }}>
            <b>حصة {c.exercise}</b>
            <p style={{ fontWeight: 600, lineHeight: 1.9 }}>{c.instruction_ar || c.instruction}</p>
            <p style={{ lineHeight: 1.9 }}>{c.answers_ar || ''}</p>
          </div>)}
          {(l.workbook || []).map((w: any, i: number) => <div key={'w' + i} style={{ marginBottom: 10 }}>
            <b>واجب {w.exercise}</b>
            <p style={{ fontWeight: 600, lineHeight: 1.9 }}>{w.instruction_ar || w.instruction}</p>
            {(w.answers || []).map((a: any, ai: number) => <p key={ai} style={{ lineHeight: 1.9 }}>
              {a.n}. <b dir="ltr">{a.answer}</b>{a.why_ar ? ' — ' + a.why_ar : ''}</p>)}
          </div>)}
        </div>}
      </div>}

      <button className="primary-btn full" disabled={done.includes(l.id)} onClick={() => complete(l.id)}>
        {done.includes(l.id) ? 'الدرس هذا مكمل ✓' : 'كملت الدرس هذا'}
      </button>
    </div>;
  }

  return <div>
    <div className="page-heading">
      <h1>منهج الإعدادي</h1>
      <p>أولى وثانية وثالثة إعدادي — 188 درس، الشرح كله بالليبي باش تفهم بسرعة.</p>
    </div>
    <div className="rd-prep-grades">
      {PREP.grades.map((g: any) => <button key={g.id}
        className={'rd-prep-grade' + (g.id === gradeId ? ' on' : '')}
        onClick={() => setGradeId(g.id)}>
        <b>{g.title_ar}</b>
        <span dir="ltr">{g.title_en}</span>
        <span>{total(g)} درس · كملت {doneIn(g)}</span>
        <span className="mini-progress" style={{ width: '100%' }}>
          <i style={{ width: Math.round(doneIn(g) / Math.max(1, total(g)) * 100) + '%' }} /></span>
      </button>)}
    </div>
    {grade.units.map((u: any) => <div key={u.id}>
      <div className="rd-prep-unit">الوحدة {u.order}: {u.title_ar} <small dir="ltr" style={{ color: 'var(--muted)' }}>{u.title_en}</small></div>
      <div className="rd-prep-lessons">
        {u.lessons.map((l: any) => <button key={l.id} className="rd-prep-lesson"
          onClick={() => { setLesson(l); setAnswers({}); setShowAnswers(false); }}>
          <span className="code">{l.code}{done.includes(l.id) ? ' · مكمل ✓' : ''}</span>
          <b dir="ltr" style={{ textAlign: 'left' }}>{l.title_en}</b>
          <small>{l.title_ar}</small>
        </button>)}
      </div>
    </div>)}
  </div>;
}
