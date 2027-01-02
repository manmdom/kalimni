'use client';
/**
 * OnboardingScreen — Batch 1 approved onboarding (kalimni_batch1/preview.html
 * onboarding()). Requires src/app/batch1.css; root carries .b1 because it
 * renders inside the name-gate overlay, outside the Shell. Markup/class
 * names unchanged; fields are the real settings (name, goalMin, reminder).
 * Props: name, goalMin, reminder, reminderOn, onFinish({name,goalMin,
 *        reminder,reminderOn}), onSkip().
 * Mascot reuses existing BASE+'/mascot/hero-reindeer-wave.webp'.
 */
import {useState} from 'react';
import {BASE} from '../../../app/base';

export default function OnboardingScreen(props: any) {
  const p = props || {};
  const [name, setName] = useState(p.name || '');
  const [goalMin, setGoalMin] = useState(typeof p.goalMin === 'number' ? p.goalMin : 10);
  const [reminder, setReminder] = useState(p.reminder || '18:00');
  const [reminderOn, setReminderOn] = useState(!!p.reminderOn);
  const onSkip = typeof p.onSkip === 'function' ? p.onSkip : () => {};
  const onFinish = typeof p.onFinish === 'function' ? p.onFinish : () => {};

  return (
    <div className="b1">
      <section className="onboard"><img src={BASE + '/mascot/hero-reindeer-wave.webp'} alt="" />
        <h2>أهلاً بيك في كلّمني</h2>
        <p>أنا غزال الرنة، رفيقك وبنرافقك وانت تتعلم الإنجليزي بالليبي.<br />183 درس من A0 لـ C1، و188 درس إعدادي — شن فيك اليوم؟ عرّفني بنفسك باش نبدو صح.</p>
        <div className="ocard">
          <h3>شن اسمك؟</h3>
          <input className="inp" placeholder="اسمك" value={name} onChange={(e) => setName(e.target.value)} />
          <h3>قداش تبي تتعلم كل يوم؟</h3>
          <div className="goalchips">{[5, 10, 20, 30].map((n) => (
            <button type="button" key={n} aria-pressed={n === goalMin} className={'gchip' + (n === goalMin ? ' on' : '')} onClick={() => setGoalMin(n)}>{n} دقايق</button>
          ))}</div>
          <h3>تبي تذكير يومي؟</h3>
          <div className="togglerow"><span>ذكّرني كل يوم في الوقت هذا</span>
            <span style={{display: 'inline-flex', gap: 12, alignItems: 'center'}}>
              <input type="time" value={reminder} onChange={(e) => setReminder(e.target.value)} aria-label="وقت التذكير" />
              <button type="button" className={'switch' + (reminderOn ? ' on' : '')} aria-label="التذكير" aria-pressed={reminderOn}
                onClick={() => setReminderOn(!reminderOn)}><i /></button></span></div>
          <button type="button" className="btn full" onClick={() => onFinish({name: name.trim(), goalMin, reminder, reminderOn})}>يلا نبدو</button>
          <button type="button" className="btn ghost full" style={{marginTop: 12}} onClick={onSkip}>فوّت توا</button>
        </div></section>
    </div>
  );
}
