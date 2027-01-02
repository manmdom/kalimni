'use client';
/**
 * PathScreen — port of kalimni_new path() + skillRows() progress panel.
 * Requires src/app/screens-a.css imported by the app shell. All props optional.
 *
 * Props (props:any):
 *   levels?: Array<{id:string,name?:string,lessons?:Array<{
 *     id?,title,topic?,goal?,minutes?,words?,patterns?,listening?,dialogue?}>}>
 *           defaults to A0..C1 shells with no lessons
 *   level?: string            current level id (alias: currentLevel; default first)
 *   done?: string[]           completed lesson ids (e.g. 'a0-01') and/or titles
 *   xp?: number, streak?: number, name?: string
 *   skills?: Array<[icon,label,desc,pct,detail]>  skillRows override; else
 *           computed from levels/done like kalimni_new skillRows()
 *   hwDone?: string[]         completed homework ids (واجب skill row)
 *   onSelectLevel?: (id:string)=>void
 *   onOpenLesson?: (title:string, levelId:string, index:number)=>void
 *   onTab?: (id:string)=>void  'prep' | 'review'
 */
import {BASE} from '../../../app/base';
import {useState} from 'react';

const DEFAULT_LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'].map((id) => ({id, name: '', lessons: [] as any[]}));
const lessonId = (l: any, i: number) => String(l.id).toLowerCase() + '-' + String(i + 1).padStart(2, '0');

export default function PathScreen(props: any) {
  const [practice,setPractice]=useState('');const [practiceFeed,setPracticeFeed]=useState('');
  const p = props || {};
  const levels = Array.isArray(p.levels) && p.levels.length ? p.levels : DEFAULT_LEVELS;
  const curId = p.level || p.currentLevel || levels[0].id;
  const cur = levels.find((l: any) => l.id === curId) || levels[0];
  const lessons = Array.isArray(cur.lessons) ? cur.lessons : [];
  const done: string[] = Array.isArray(p.done) ? p.done : [];
  const isDone = (l: any, ls: any, i: number) =>
    done.includes(lessonId(l, i)) || (ls && ls.id && done.includes(ls.id)) || (ls && done.includes(ls.title));
  const doneIn = lessons.filter((ls: any, i: number) => isDone(cur, ls, i)).length;
  const pct = lessons.length ? Math.round((doneIn / lessons.length) * 100) : 0;
  const nextIdx = Math.max(0, lessons.findIndex((ls: any, i: number) => !isDone(cur, ls, i)));
  const next = lessons[nextIdx];
  const onTab = typeof p.onTab === 'function' ? p.onTab : () => {};
  const onSelectLevel = typeof p.onSelectLevel === 'function' ? p.onSelectLevel : () => {};
  const onOpenLesson = typeof p.onOpenLesson === 'function' ? p.onOpenLesson : () => {};

  // skillRows(): same aggregation as kalimni_new, from whatever data was passed.
  let skills = Array.isArray(p.skills) ? p.skills : null;
  if (!skills) {
    const total = levels.reduce((a: number, l: any) => a + ((l.lessons && l.lessons.length) || 0), 0);
    let vocab = 0, vocabTotal = 0, pat = 0, patTotal = 0, listen = 0, conv = 0, doneTotal = 0;
    levels.forEach((l: any) => (l.lessons || []).forEach((ls: any, i: number) => {
      vocabTotal += (ls.words || []).length;
      patTotal += (ls.patterns || []).length;
      if (isDone(l, ls, i)) {
        doneTotal++;
        vocab += (ls.words || []).length;
        pat += (ls.patterns || []).length;
        if (ls.listening) listen++;
        if (ls.dialogue) conv++;
      }
    }));
    const hwDone = Array.isArray(p.hwDone) ? p.hwDone.length : 0;
    const pc = (a: number, b: number) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
    skills = [
      ['د', 'الدروس', 'دروس كملتها من المسار كله', pc(doneTotal, total), `${doneTotal} من ${total}`],
      ['س', 'الاستماع', 'مقاطع استماع الدروس اللي كملتها', pc(listen, total), `${listen} من ${total}`],
      ['ح', 'المحادثة', 'حوارات الدروس اللي كملتها', pc(conv, total), `${conv} من ${total}`],
      ['ك', 'المفردات', 'كلمات الدروس اللي كملتها من كل الكلمات', pc(vocab, vocabTotal), `${vocab} من ${vocabTotal}`],
      ['ن', 'الأنماط', 'أنماط الدروس اللي كملتها من كل الأنماط', pc(pat, patTotal), `${pat} من ${patTotal}`],
      ['و', 'الواجب', 'واجبات كملتها وحليتها', pc(hwDone, total), `${hwDone} من ${total}`],
    ];
  }

  return (
    <div className="kn-screen">
      <section>
        <div className="kn-wrap">
          <div className="kn-banner">
            <img className="kn-deer" src={BASE + '/mascot/hero-flags.webp'} alt="غزال الرنة" />
            <div>
              <h2 className="kn-h2">مسار التعلّم</h2>
              <p>اختر مستواك وابدأ رحلتك نحو إتقان الإنجليزية، خطوة بخطوة بالليبي.</p>
            </div>
            <div className="kn-banner-stats">
              <div className="kn-banner-stat"><b>{p.streak || 0}</b><small>أيام متتالية</small></div>
              <div className="kn-banner-stat"><b>{p.xp || 0} XP</b><small>نقاطك</small></div>
            </div>
          </div>

          <div className="kn-level-cards">
            {levels.map((x: any) => (
              <button
                key={x.id}
                className={'kn-level-card' + (x.id === cur.id ? ' kn-on' : '')}
                onClick={() => onSelectLevel(x.id)}
              >
                {x.id === cur.id && (<><span className="kn-cur">مستواك الحالي</span><span className="kn-tick">✓</span></>)}
                <b>{x.id}</b>
                <span>{x.name || ''}</span>
              </button>
            ))}
          </div>

          <div className="kn-info-grid">
            <div className="kn-info-card">
              <b style={{color: '#3d2fb8'}}>معلومات مستواك {cur.id}</b>
              <div style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 14}}>
                <span className="kn-level-badge">{cur.id}</span>
                <div className="kn-progress" style={{flex: 1}}><i style={{width: `${pct}%`}} /></div>
                <b>{pct}%</b>
              </div>
              <p className="kn-ar">أكملت {doneIn} من {lessons.length} درس</p>
            </div>
            <div className="kn-info-card kn-cream">
              <b style={{color: '#3d2fb8'}}>⭐ أنت على الطريق الصحيح!</b>
              <p className="kn-ar">
                أكمل المزيد للوصول إلى المستوى التالي.
                {next ? ` درسك الجاي: ${next.title}` : ' كملت دروس المستوى هذا، برافو عليك!'}
              </p>
              {next && (
                <button className="kn-btn kn-small" onClick={() => onOpenLesson(next.title, cur.id, nextIdx)}>
                  استمرار التعلم ▶
                </button>
              )}
            </div>
          </div>

          <div className="kn-card">
            <h3>تقدّمي</h3>
            {skills.map((s: any, i: number) => (
              <div className="kn-skill-row" key={i}>
                <span className="kn-skill-ico">{s[0]}</span>
                <div>
                  <b>{s[1]}</b>
                  <small>{s[2]}{s[4] ? ` · ${s[4]}` : ''}</small>
                  <div className="kn-skill-bar"><i style={{width: `${Math.max(0, Math.min(100, s[3] || 0))}%`}} /></div>
                </div>
                <span className="kn-skill-pct">{s[3] || 0}%</span>
              </div>
            ))}
          </div>

          <h3 style={{color: '#3d2fb8'}}>استكشف الدروس</h3>
          <div className="kn-explore">
            {levels.slice(0,4).map((x:any)=>(
              <button key={x.id} className="kn-explore-card" onClick={()=>onSelectLevel(x.id)}>
                <img src={BASE+'/badges/'+String(x.id).toLowerCase()+'.webp'} alt="" loading="lazy" onError={(e:any)=>{e.currentTarget.style.display='none'}} />
                <b>{x.name||('مستوى '+x.id)}</b>
                <span>{x.goal||'دروس قصيرة بالليبي خطوة بخطوة'}</span>
                <div className="kn-meta">{x.id} · {(x.lessons||[]).length} درس</div>
              </button>
            ))}
          </div>

          <div className="kn-path-grid">
          <div>
          <h3 style={{color: '#3d2fb8'}}>دروس {cur.id}{cur.name ? ` · ${cur.name}` : ''}</h3>
          {lessons.length ? (
            <div className="kn-lessons">
              {lessons.map((ls: any, i: number) => (
                <button key={ls.id || ls.title || i} className="kn-lesson" onClick={() => onOpenLesson(ls.title, cur.id, i)}>
                  <b>{i + 1}. {ls.title}</b>
                  <span style={{display: 'block'}}>{ls.topic || ls.goal || ''}</span>
                  <div className="kn-meta">
                    {ls.minutes ? `${ls.minutes} دقائق` : ''}{isDone(cur, ls, i) ? ' · ✓ منجز' : ''}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="kn-ar">دروس المستوى هذا بتظهر هنا أول ما توصلنا البيانات.</p>
          )}

          </div>
          <aside className="kn-practice">
            <img src={BASE+'/mascot/hero-flags.webp'} alt="" />
            <h3>تدرّب توا</h3>
            {(()=>{const pat=(Array.isArray(p.patterns)&&p.patterns.length)?p.patterns[Math.floor(Date.now()/864e5)%p.patterns.length]:null;return pat?<>
              <p className="kn-practice-en" dir="ltr">{pat.en}</p>
              <p className="kn-ar">{pat.ar}</p>
              <button className="kn-btn kn-small" onClick={()=>{if(p.speak)p.speak(pat.en)}}>اسمع النطق</button>
              <div className="kn-practice-input">
                <input value={practice} onChange={(e:any)=>setPractice(e.target.value)} placeholder="اكتب الجملة بالإنجليزي" dir="ltr" />
                <button className="kn-btn kn-small" onClick={()=>{const ok=practice.trim().toLowerCase().replace(/[^a-z ]/g,'')===String(pat.en).toLowerCase().replace(/[^a-z ]/g,'');setPracticeFeed(ok?'صح! أحسنت.':'مش صح، جرّب مرة ثانية.');if(p.onAnswer)p.onAnswer(ok)}}>تحقق</button>
              </div>
              {practiceFeed&&<p className="kn-ar" role="status">{practiceFeed}</p>}
            </>:<p className="kn-ar">افتح درسك الجاي وابدأ التمرين.</p>})()}
          </aside>
          </div>

          <div className="kn-info-grid" style={{marginTop: 26}}>
            <button className="kn-info-card" onClick={() => onTab('prep')}>
              <b style={{color: '#3d2fb8'}}>منهج الإعدادي 7 · 8 · 9</b>
              <p className="kn-ar">دروس الصفوف كاملة مع حل كتاب الحصة والواجب.</p>
            </button>
            <button className="kn-info-card kn-cream" onClick={() => onTab('review')}>
              <b style={{color: '#3d2fb8'}}>🏆 تحدي اليوم</b>
              <p className="kn-ar">أجب على أسئلة اليوم واربح +50 XP.</p>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
