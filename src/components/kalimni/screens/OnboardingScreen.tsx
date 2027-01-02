'use client';
/**
 * OnboardingScreen — port of kalimni_new onboarding() (name, daily goal,
 * reminder) with the mascot hero. Requires src/app/screens-a.css imported
 * by the app shell. All props optional; local state seeds from props.
 *
 * Props (props:any):
 *   name?: string               initial name
 *   goalMin?: number            5 | 10 | 20 | 30 (default 10)
 *   reminder?: string           'HH:MM' (default '18:00')
 *   reminderOn?: boolean        daily reminder toggle (default false)
 *   onFinish?: (v:{name:string,goalMin:number,reminder:string,reminderOn:boolean})=>void
 *   onSkip?: ()=>void           "فوّت توا" (fallback: onTab('home'))
 *   onTab?: (id:string)=>void
 */
import {useState} from 'react';
import {BASE} from '../../../app/base';

export default function OnboardingScreen(props: any) {
  const p = props || {};
  const [name, setName] = useState(p.name || '');
  const [goalMin, setGoalMin] = useState(typeof p.goalMin === 'number' ? p.goalMin : 10);
  const [reminder, setReminder] = useState(p.reminder || '18:00');
  const [reminderOn, setReminderOn] = useState(!!p.reminderOn);
  const onTab = typeof p.onTab === 'function' ? p.onTab : () => {};
  const onSkip = typeof p.onSkip === 'function' ? p.onSkip : () => onTab('home');
  const onFinish = typeof p.onFinish === 'function' ? p.onFinish : () => onTab('home');

  return (
    <div className="kn-screen">
      <section>
        <div className="kn-onboard">
          <img src={BASE + '/mascot/hero-flags.webp'} alt="غزال الرنة" />
          <h1 className="kn-h1">أهلاً بيك في كلّمني</h1>
          <p className="kn-lead">
            أنا غزال الرنة، بنرافقك وانت تتعلم الإنجليزي بالليبي.
            شن فيك اليوم؟ عرّفني بنفسك باش نبدو صح.
          </p>

          <div className="kn-card" style={{textAlign: 'start', marginTop: 26}}>
            <h3>شن اسمك؟</h3>
            <input
              className="kn-input"
              type="text"
              placeholder="اسمك"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{width: '100%', direction: 'rtl', textAlign: 'right'}}
            />

            <h3 style={{marginTop: 22}}>قداش تبي تتعلم كل يوم؟</h3>
            <div className="kn-goalchips">
              {[5, 10, 20, 30].map((n) => (
                <button
                  key={n}
                  className={'kn-chip' + (goalMin === n ? ' kn-on' : '')}
                  onClick={() => setGoalMin(n)}
                >
                  {n} دقايق
                </button>
              ))}
            </div>

            <h3>تبي تذكير يومي؟</h3>
            <div className="kn-toggle-row">
              <span>ذكّرني كل يوم في الوقت هذا</span>
              <span style={{display: 'inline-flex', alignItems: 'center', gap: 12}}>
                <input
                  className="kn-input"
                  type="time"
                  value={reminder}
                  onChange={(e) => setReminder(e.target.value)}
                  aria-label="وقت التذكير"
                />
                <button
                  className={'kn-switch' + (reminderOn ? ' kn-on' : '')}
                  aria-pressed={reminderOn}
                  aria-label="تفعيل التذكير اليومي"
                  onClick={() => setReminderOn(!reminderOn)}
                >
                  <i />
                </button>
              </span>
            </div>

            <br />
            <button
              className="kn-btn kn-full"
              onClick={() => onFinish({name: name.trim(), goalMin, reminder, reminderOn})}
            >
              يلا نبدو
            </button>
            <button className="kn-btn kn-ghost kn-full" style={{marginTop: 10}} onClick={onSkip}>
              فوّت توا
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
