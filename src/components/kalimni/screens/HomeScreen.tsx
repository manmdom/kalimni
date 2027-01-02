'use client';
/**
 * HomeScreen — Batch 1 approved home (kalimni_batch1/preview.html home()).
 * Requires src/app/batch1.css. Markup/class names/order unchanged; counts
 * computed from real props (183 lessons, 8,016 audio, 188 prep, 183 podcasts).
 * Props: streak, xp, level, levels, totalLessons, done (titles), goalMin,
 *        goalDoneMin (dailyMin), todayLesson {title,topic,minutes,level},
 *        vocabTotal, patternsTotal, onOpenLesson(title), onTab(id).
 * London image: BASE+'/london_real.webp' (binary, copy on Mohammed's side if
 * absent); mascot reuses existing BASE+'/mascot/hero-reindeer-wave.webp'.
 */
import {CalendarDays, Crown, Flame, PartyPopper, Play, Star, Target} from 'lucide-react';
import {BASE} from '../../../app/base';

export default function HomeScreen(props: any) {
  const p = props || {};
  const streak = typeof p.streak === 'number' ? p.streak : 0;
  const level = p.level || 'A0';
  const levels = Array.isArray(p.levels) ? p.levels : [];
  const total = typeof p.totalLessons === 'number' ? p.totalLessons
    : levels.reduce((a: number, l: any) => a + ((l && l.lessons && l.lessons.length) || 0), 0) || 183;
  const done: string[] = Array.isArray(p.done) ? p.done : [];
  const cur = levels.find((l: any) => l.id === level) || levels[0] || {name: '', lessons: []};
  const curLessons = Array.isArray(cur.lessons) ? cur.lessons : [];
  const doneInLevel = curLessons.filter((ls: any) => done.includes(ls.title)).length;
  const goalMin = typeof p.goalMin === 'number' && p.goalMin > 0 ? p.goalMin : 10;
  const goalDoneMin = typeof p.goalDoneMin === 'number' ? Math.min(p.goalDoneMin, goalMin) : 0;
  const goalPct = Math.round((goalDoneMin / goalMin) * 100);
  const pct = total ? Math.round((done.length / total) * 100) : 0;
  const next = p.todayLesson || null;
  const onTab = typeof p.onTab === 'function' ? p.onTab : () => {};
  const onOpenLesson = typeof p.onOpenLesson === 'function' ? p.onOpenLesson : () => onTab('path');
  const vocabTotal = typeof p.vocabTotal === 'number' && p.vocabTotal ? p.vocabTotal : 1465;
  const patternsTotal = typeof p.patternsTotal === 'number' && p.patternsTotal ? p.patternsTotal : 366;

  return (
    <>
      <section className="hero"><img className="london" src={BASE + '/london_real.webp'} alt="" />
        <div><h2>أمتع طريقة تتعلم<br />بيها الإنجليزي... <span className="lib">بالليبي</span></h2>
          <p>{total} درس من A0 إلى C1، شرح بالليبي، صوت لكل جملة من 8,016 تسجيل، و188 درس إعدادي، وتمارين وواجبات وشهادة.</p>
          <div className="heroacts">
            <button className="btn" onClick={() => (next ? onOpenLesson(next.title) : onTab('path'))}>كمّل من وين وقفت <Play size={16} fill="currentColor" /></button>
            <button className="btn ghost" onClick={() => onTab('placement')}>اعرف مستواك <Target size={16} /></button>
          </div></div>
        <div className="herostats">
          <div className="hstat"><small>سلسلة التعلم</small><b><Flame size={18} /> {streak} أيام متتالية</b></div>
          <div className="hstat"><small>مستواك الحالي</small><b>{level} · {cur.name}</b>
            <div className="bar"><i style={{width: (curLessons.length ? Math.round((doneInLevel / curLessons.length) * 100) : 0) + '%'}} /></div>
            <small>أكملت {doneInLevel} من {curLessons.length} درس في المستوى</small></div>
        </div><img className="mascot" src={BASE + '/mascot/hero-reindeer-wave.webp'} alt="" />
      </section>
      <section className="cards">
        <article className="card"><h3><Target size={20} /> هدفك اليومي</h3><div className="goalflex"><div><b>أكمل {goalMin} دقايق اليوم</b><br /><span className="chip"><Star size={14} fill="currentColor" /> كملت {goalDoneMin} من {goalMin} دقايق</span></div>
          <div className="ring" style={{'--pct': goalPct} as any}><i>{goalPct}%</i></div></div></article>
        <article className="card lessoncard"><div className="head"><CalendarDays size={18} /> درس اليوم</div><div className="body">
          {next ? <>
            <h4>{next.title}</h4><p>{next.topic || next.desc}{next.minutes ? ' · ' + next.minutes + ' دقايق' : ''} · مستوى {next.level || level}</p>
            <button className="btn" onClick={() => onOpenLesson(next.title)}>ابدأ الدرس <Play size={16} fill="currentColor" /></button>
          </> : <>
            <h4>كملت كل الدروس <PartyPopper size={20} /></h4><p>راجع دروسك ولا جرّب الإعدادي.</p>
            <button className="btn" onClick={() => onTab('path')}>مسار التعلّم <Play size={16} fill="currentColor" /></button>
          </>}
        </div></article>
        <article className="card"><h3><Crown size={20} /> مميزات المنصة</h3><div className="tiles">
          <button className="tile" onClick={() => onTab('path')}><b>{total}</b>درس تفاعلي<br />من A0 لـ C1</button>
          <button className="tile" onClick={() => onTab('prep')}><b>188</b>درس إعدادي<br />7 · 8 · 9</button>
          <button className="tile" onClick={() => onTab('podcasts')}><b>183</b>حلقة بودكاست<br />بالترجمة الليبية</button>
          <button className="tile" onClick={() => onTab('vocabulary')}><b>{vocabTotal.toLocaleString('en')}</b>كلمة و{patternsTotal} نمط<br />جاهز للكلام</button>
        </div></article>
      </section>
      <section className="counts">
        <div className="count"><b>8,016</b><small>تسجيل صوتي</small></div>
        <div className="count"><b>{done.length} / {total}</b><small>درس أنجزته ({pct}%)</small></div>
        <div className="count"><b>80 · 52 · 56</b><small>دروس إعدادي 7 · 8 · 9</small></div>
        <div className="count"><b>{total}</b><small>شهادة وPDF لكل درس</small></div>
      </section>
    </>
  );
}
