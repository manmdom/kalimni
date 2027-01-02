'use client';
/**
 * AchievementsScreen — port of kalimni_new achieve() (~562).
 * Props (all optional):
 *   xp?: number (0) · streak?: number (0) · doneCount?: number (0)
 *   totalLessons?: number (0) · rewards?: {icon?,title,cost}[] (design defaults)
 *   onRedeem?: (reward) => void   — spend XP on a reward
 *   onNavigate?: (view: string) => void  — 'path' | 'certificate' (alias: go)
 */
import { BASE } from '../../../app/base';

const DEFAULT_REWARDS = [
  { icon: '🎁', title: 'صندوق مفاجآت', cost: 300 },
  { icon: '🏆', title: 'كأس الإنجاز', cost: 200 },
  { icon: '⭐', title: 'ملصق نجمة', cost: 150 },
  { icon: '🧢', title: 'قبعة مميزة', cost: 100 },
];

export default function AchievementsScreen(props: any) {
  const xp = props?.xp ?? 0;
  const streak = props?.streak ?? 0;
  const done = props?.doneCount ?? props?.done?.length ?? 0;
  const total = props?.totalLessons ?? 0;
  const rewards = props?.rewards?.length ? props.rewards : DEFAULT_REWARDS;
  const go = props?.onNavigate || props?.go;
  const pct = total ? Math.min(100, (done / total) * 100) : 0;
  return (
    <section className="kn-screen">
      <div className="kn-wrap">
        <div className="kn-banner">
          <img className="kn-deer" src={BASE + '/mascot/reindeer_achievement.png'} alt="غزال الرنة" />
          <div>
            <h2>مكافآت وإنجازاتك</h2>
            <p>مستمر في التألق! اجمع النقاط وافتح المكافآت.</p>
          </div>
          <div className="kn-banner-stats">
            <div className="kn-banner-stat"><b>🔥 {streak}</b><small>أيام متتالية</small></div>
            <div className="kn-banner-stat"><b>✓ {done}</b><small>درس مكتمل</small></div>
            <div className="kn-banner-stat"><b>⭐ {xp}</b><small>نقطة خبرة</small></div>
          </div>
        </div>
        <div className="kn-progress"><i style={{ width: pct + '%' }} /></div>
        <p className="kn-ar">أنجزت {done} من {total} درس.</p>
        <h3>المكافآت ⭐ {xp}</h3>
        <div className="kn-reward-grid">
          {rewards.map((r: any, i: number) => {
            const cost = r.cost ?? 0;
            const afford = xp >= cost;
            return (
              <div className="kn-reward-card" key={r.title ?? i}>
                <div className="kn-ico">{r.icon ?? '⭐'}</div>
                <b>{r.title}</b>
                <span>⭐ {cost}</span>
                <br />
                <button
                  type="button"
                  className={'kn-btn kn-small' + (afford ? '' : ' kn-ghost')}
                  disabled={!afford}
                  onClick={() => props?.onRedeem?.(r)}
                >
                  {afford ? 'استخدم مكافأتك' : 'نقاطك ما تكفيش'}
                </button>
              </div>
            );
          })}
        </div>
        <div className="kn-actions">
          <button type="button" className="kn-btn" onClick={() => go?.('path')}>أكمل التعلم ▶</button>
          <button type="button" className="kn-btn kn-ghost" onClick={() => go?.('certificate')}>شهادتي</button>
        </div>
      </div>
    </section>
  );
}
