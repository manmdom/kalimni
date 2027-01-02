'use client';
/**
 * HomeScreen — port of kalimni_new home() (model-home hero + cards + banner).
 * Requires src/app/screens-a.css imported by the app shell. All props optional.
 *
 * Props (props:any):
 *   name?: string                 learner name (greeting bubble)
 *   streak?: number               consecutive days (default 1)
 *   xp?: number                   total XP; hero shows xp % 100 / 100
 *   level?: string                current level id, e.g. 'A0' (default 'A0')
 *   levels?: Array<{id,name?,lessons?:any[]}>  used for total lesson count
 *   totalLessons?: number         overrides computed total
 *   done?: string[]               completed lesson ids/titles (goal ring fallback)
 *   levelPct?: number             0-100 goal-ring percent (else from done/total)
 *   todayLesson?: {id?,title?,desc?}  "درس اليوم" card (defaults to greetings)
 *   onTab?: (id:string)=>void     'path' | 'placement' | 'listening' | 'account' | 'achieve'
 *   onOpenLesson?: (titleOrId:string)=>void  start today's lesson
 *   speak?: (text:string)=>void   optional, e.g. mascot greeting audio
 */
import {useState} from 'react';
import {BASE} from '../../../app/base';

const I = ({d}: any) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
);

export default function HomeScreen(props: any) {
  const p = props || {};
  const streak = typeof p.streak === 'number' ? p.streak : 1;
  const xp = typeof p.xp === 'number' ? p.xp : 0;
  const level = p.level || 'A0';
  const levels = Array.isArray(p.levels) ? p.levels : [];
  const total = typeof p.totalLessons === 'number'
    ? p.totalLessons
    : levels.reduce((a: number, l: any) => a + ((l && l.lessons && l.lessons.length) || 0), 0);
  const doneCount = Array.isArray(p.done) ? p.done.length : 0;
  const levelPct = typeof p.levelPct === 'number'
    ? Math.max(0, Math.min(100, Math.round(p.levelPct)))
    : total ? Math.round((doneCount / total) * 100) : 0;
  const today = p.todayLesson || {};
  const todayTitle = today.title || 'التحيات والردود الشائعة';
  const onTab = typeof p.onTab === 'function' ? p.onTab : () => {};
  const onOpenLesson = typeof p.onOpenLesson === 'function' ? p.onOpenLesson : () => onTab('path');
  const [greet, setGreet] = useState(false);

  const greetMascot = () => {
    setGreet(false);
    requestAnimationFrame(() => setGreet(true));
    if (typeof p.speak === 'function') p.speak('Hello!');
    setTimeout(() => setGreet(false), 2600);
  };

  return (
    <div className="kn-screen">
      <section className="kn-home-hero">
        <div className="kn-home-stats">
          <div className="kn-home-stat">
            <div className="kn-streak-line">
              <svg className="kn-flame" viewBox="0 0 48 56" aria-hidden="true">
                <path d="M24 2c3 12 17 17 17 32a17 17 0 0 1-34 0c0-8 4-13 8-19 1 5 3 8 7 10C20 16 21 8 24 2Z" fill="#ff7a1a" />
                <path d="M24 25c2 6 8 8 8 15a8 8 0 0 1-16 0c0-6 5-9 8-15Z" fill="#ffc400" />
              </svg>
              <div>
                <small>سلسلة التعلم</small>
                <b>{streak} {streak === 1 ? 'يوم' : 'أيام'} متتالية</b>
              </div>
            </div>
          </div>
          <div className="kn-home-stat">
            <div className="kn-level-line">
              <div><small>مستواك الحالي</small></div>
              <span className="kn-level-badge">{level}</span>
            </div>
            <div className="kn-progress" style={{marginTop: 17}}>
              <i style={{width: `${xp % 100}%`}} />
            </div>
            <div className="kn-xp-line"><span>★</span> XP {xp % 100} / 100</div>
          </div>
        </div>

        <div className="kn-home-copy">
          <h1>أمتع طريقة تتعلم<br />بيها الإنجليزي...<span className="kn-libyan">بالليبي</span></h1>
          <p className="kn-lead">
            {total ? `${total} درس من A0 إلى C1، ` : 'دروس من A0 إلى C1، '}
            شرح بالليبي، صوت لكل جملة، وتمارين وواجبات وشهادة.
          </p>
          <div className="kn-home-actions">
            <button className="kn-btn" onClick={() => onTab('path')}>ابدأ توا <span className="kn-play-tri" /></button>
            <button className="kn-btn kn-ghost" onClick={() => onTab('placement')}>اعرف مستواك <span className="kn-target" /></button>
          </div>
        </div>

        <div className="kn-home-mascot">
          <span className="kn-star kn-s1">★</span>
          <span className="kn-star kn-s2">★</span>
          <span className="kn-star kn-s3">★</span>
          <span className={'kn-bubble' + (greet ? ' kn-show' : '')}>
            أهلاً بيك{p.name ? ` يا ${p.name}` : ''}! شن فيك اليوم؟ يلا نتعلمو
          </span>
          <img
            className={greet ? 'kn-greet' : ''}
            src={BASE + '/mascot/hero-flags.webp'}
            alt="غزال الرنة"
            onClick={greetMascot}
          />
        </div>
      </section>

      <section className="kn-home-cards">
        <article className="kn-home-card">
          <div className="kn-card-title"><span className="kn-target" />هدفك اليومي</div>
          <div className="kn-goal-flex">
            <div className="kn-goal-copy">
              أكمل<br />درس واحد اليوم<br />
              <span className="kn-goal-chip">★ متبقي: 1 درس فقط</span>
            </div>
            <div className="kn-goal-ring" style={{'--kn-pct': `${levelPct}%`} as any}>
              <i>{levelPct}%</i>
            </div>
          </div>
        </article>

        <article className="kn-home-card kn-lesson-card">
          <div className="kn-lesson-head">درس اليوم</div>
          <div className="kn-lesson-body">
            <div>
              <h3>{todayTitle}</h3>
              <p>{today.desc || 'تعلم كيف تبدأ محادثة بالإنجليزي'}</p>
              <button className="kn-btn" onClick={() => onOpenLesson(today.id || todayTitle)}>
                ابدأ الدرس <span className="kn-play-tri" />
              </button>
            </div>
            <div className="kn-speech-art" aria-hidden="true">
              <span className="kn-speech kn-hello">Hello!</span>
              <span className="kn-speech kn-hi">Hi!</span>
            </div>
          </div>
        </article>

        <article className="kn-home-card">
          <div className="kn-card-title"><span style={{color: '#ffb400', fontSize: 30}}>♛</span>مميزات المنصة</div>
          <div className="kn-feature-grid">
            <button className="kn-feature-tile" onClick={() => onTab('path')}>
              <I d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2Z" />
              دروس تفاعلية<br />وممتعة
            </button>
            <button className="kn-feature-tile" onClick={() => onTab('listening')}>
              <I d="M4 14v-2a8 8 0 0 1 16 0v2" />
              استماع<br />ومحادثة
            </button>
            <button className="kn-feature-tile" onClick={() => onTab('account')}>
              <I d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
              متابعة تقدمك
            </button>
            <button className="kn-feature-tile" onClick={() => onTab('achieve')}>
              <I d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0Z" />
              مكافآت وجوائز
            </button>
          </div>
        </article>
      </section>

      <section className="kn-home-bottom">
        <div className="kn-home-banner">
          <div className="kn-reward">
            <span className="kn-gift" aria-hidden="true">★</span>
            <span>مكافأة اليوم<br /><b>+ 20 XP</b></span>
          </div>
          <div className="kn-encourage">
            <span className="kn-heart">♥</span>
            <span>ممتاز! استمر في التعلم، أنت على الطريق الصحيح!</span>
            <img className="kn-mini-deer" src={BASE + '/mascot/hero-flags.webp'} alt="" />
          </div>
        </div>
      </section>
    </div>
  );
}
