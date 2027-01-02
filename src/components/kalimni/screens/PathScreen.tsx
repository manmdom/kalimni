'use client';
/**
 * PathScreen — Batch 1 approved learning path (kalimni_batch1/preview.html path()).
 * Requires src/app/batch1.css. Markup/class names/order unchanged; percentages
 * computed from real progress vs real totals (183 / 1,465 / 366).
 * Props: levels, level, done (titles), xp, streak, hwDone (titles),
 *        listenDone, convDone, vocabDone, vocabTotal, patternsDone,
 *        patternsTotal, patterns (pattern of the day by date index),
 *        speak(text), onAnswer(ok), onSelectLevel(id), onOpenLesson(title), onTab(id).
 * London image: BASE+'/london_real.webp' (binary, copy if absent);
 * mascot reuses existing BASE+'/mascot/hero-reindeer-wave.webp'.
 */
import {useState} from 'react';
import {Check, Play, Volume2} from 'lucide-react';
import {BASE} from '../../../app/base';

const FALLBACK_PATTERN = {en: "We're all in the same boat.", ar: 'كلنا في نفس القارب.', level: 'C1', lesson: 'التعابير الاصطلاحية'};

export default function PathScreen(props: any) {
  const p = props || {};
  const [typed, setTyped] = useState('');
  const [feed, setFeed] = useState('');
  const levels = Array.isArray(p.levels) && p.levels.length ? p.levels : [];
  const curId = p.level || p.currentLevel || (levels[0] && levels[0].id) || 'A0';
  const cur = levels.find((l: any) => l.id === curId) || levels[0] || {id: curId, name: '', lessons: []};
  const done: string[] = Array.isArray(p.done) ? p.done : [];
  const total = levels.reduce((a: number, l: any) => a + ((l.lessons && l.lessons.length) || 0), 0) || 183;
  const doneTotal = levels.reduce((a: number, l: any) => a + (l.lessons || []).filter((ls: any) => done.includes(ls.title)).length, 0);
  const num = (v: any, d = 0) => (typeof v === 'number' ? v : Array.isArray(v) ? v.length : d);
  const pc = (a: number, b: number) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
  const vocabTotal = num(p.vocabTotal, 1465) || 1465;
  const patternsTotal = num(p.patternsTotal, 366) || 366;
  const skills: Array<[string, string, string, number, string]> = [
    ['د', 'الدروس', 'دروس كملتها من المسار كله', pc(doneTotal, total), `${doneTotal} من ${total}`],
    ['س', 'الاستماع', 'مقاطع استماع كملتها', pc(num(p.listenDone), total), `${num(p.listenDone)} من ${total}`],
    ['ح', 'المحادثة', 'حوارات كملتها', pc(num(p.convDone), total), `${num(p.convDone)} من ${total}`],
    ['ك', 'المفردات', 'كلمات تعلمتها من كل الكلمات', pc(num(p.vocabDone), vocabTotal), `${num(p.vocabDone)} من ${vocabTotal}`],
    ['ن', 'الأنماط', 'أنماط أتقنتها من كل الأنماط', pc(num(p.patternsDone), patternsTotal), `${num(p.patternsDone)} من ${patternsTotal}`],
    ['و', 'الواجب', 'واجبات كملتها وحليتها', pc(num(p.hwDone), total), `${num(p.hwDone)} من ${total}`],
  ];
  const patterns = Array.isArray(p.patterns) ? p.patterns : [];
  const pattern = patterns.length ? patterns[Math.floor(Date.now() / 864e5) % patterns.length] : FALLBACK_PATTERN;
  const curLessons = Array.isArray(cur.lessons) ? cur.lessons : [];
  const nextIdx = curLessons.findIndex((ls: any) => !done.includes(ls.title));
  const onTab = typeof p.onTab === 'function' ? p.onTab : () => {};
  const onSelectLevel = typeof p.onSelectLevel === 'function' ? p.onSelectLevel : () => {};
  const onOpenLesson = typeof p.onOpenLesson === 'function' ? p.onOpenLesson : () => {};
  const speak = typeof p.speak === 'function' ? p.speak : () => {};
  const check = () => {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
    const ok = norm(typed) === norm(pattern.en || '');
    setFeed(ok ? 'صح، أحسنت!' : 'مش بالضبط — اسمعها وعاود المحاولة');
    if (typeof p.onAnswer === 'function') p.onAnswer(ok);
  };

  return (
    <>
      <section className="banner"><img src={BASE + '/mascot/hero-reindeer-wave.webp'} alt="" />
        <div><h2>مسار التعلّم</h2><p>اختر مستواك وابدأ رحلتك نحو إتقان الإنجليزية، خطوة بخطوة بالليبي.</p></div>
        <div className="bstats"><div className="bstat"><b>{p.streak || 0}</b><small>أيام متتالية</small></div>
          <div className="bstat"><b>{p.xp || 0} XP</b><small>نقاطك</small></div></div></section>
      <section className="levels">{levels.map((l: any) => (
        <button key={l.id} className={'level' + (l.id === curId ? ' on' : '')} onClick={() => onSelectLevel(l.id)}>
          {l.id === curId ? <span className="cur">مستواك الحالي</span> : null}<b>{l.id}</b><span>{l.name}</span>
          <small>{(l.lessons || []).length} درس</small></button>
      ))}</section>
      <div className="grid2"><div>
        <section className="panel"><h3>تقدّمي</h3>
          {skills.map((s) => (
            <div className="skill" key={s[1]}><span className="sico">{s[0]}</span>
              <div><b>{s[1]}</b><small>{s[2]} · {s[4]}</small><div className="bar"><i style={{width: s[3] + '%'}} /></div></div>
              <span className="spct">{s[3]}%</span></div>
          ))}
        </section>
        <h3 className="sec">استكشف الدروس</h3>
        <section className="explore">{levels.slice(0, 4).map((l: any) => (
          <button className="excard" key={l.id} onClick={() => onSelectLevel(l.id)}>
            <div className="eximg">{l.id === 'A2' ? <img src={BASE + '/london_real.webp'} alt="" /> : null}{l.id}</div>
            <div className="exbody"><b>{l.id} · {l.name}</b><p>{l.goal}</p>
              <div className="meta">{l.id} · {(l.lessons || []).length} درس</div></div></button>
        ))}</section>
        <h3 className="sec">دروس {cur.id} · {cur.name}</h3>
        <section className="lessons">{curLessons.slice(0, 8).map((ls: any, i: number) => (
          <button className="lesson" key={ls.title} onClick={() => onOpenLesson(ls.title)}>
            <b>{i + 1}. {ls.title}</b><p>{ls.topic}</p>
            <div className="meta"><span>{ls.minutes} دقايق</span>
              {done.includes(ls.title) ? <span className="done"><Check size={14} /> منجز</span> : i === nextIdx ? <span><Play size={13} fill="currentColor" /> درسك الجاي</span> : null}</div>
          </button>
        ))}</section>
      </div>
        <aside className="practice"><img src={BASE + '/mascot/hero-reindeer-wave.webp'} alt="" /><h3>تدرّب توا</h3>
          <p className="pen">{pattern.en}</p>
          <p className="par">{pattern.ar} · نمط من درس «{pattern.lesson}» ({pattern.level})</p>
          <button className="btn" onClick={() => speak(pattern.en)}>اسمع النطق <Volume2 size={16} /></button>
          <div className="pinput">
            <input placeholder="اكتب الجملة بالإنجليزي" value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') check(); }} />
            <button className="btn" onClick={check}>تحقق</button></div>
          {feed ? <p className="par" style={{marginTop: 12}}>{feed.startsWith('صح') ? <Check size={15} /> : null} {feed}</p> : null}
        </aside></div>
    </>
  );
}
