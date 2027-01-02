'use client';
/**
 * AccountScreen — port of kalimni_new account() (~603).
 * Props (all optional):
 *   name?: string · level?: string ('A0') · xp?: number (0) · streak?: number (0)
 *   doneCount?: number · totalLessons?: number · homeworkDone?: number
 *   online?: boolean (navigator.onLine) · avatarSrc?: string
 *   onSaveName?: (name: string) => void
 *   onCacheOffline?: () => void · onInstall?: () => void · onReset?: () => void
 *   onNavigate?: (view: string) => void — certificate|stats|word|achieve|
 *     settings|transfer|offline|verify (alias: go)
 */
import { useState } from 'react';
import { BASE } from '../../../app/base';

const LINKS: [string, string, string][] = [
  ['stats', 'إحصائياتي', 'هدفي اليومي وتقدمي كله.'],
  ['word', 'كلمة اليوم', 'كلمة جديدة بنطقها ومثالها.'],
  ['achieve', 'مكافآتي', 'نقاطك وجوائزك.'],
  ['settings', 'الإعدادات', 'الوضع الليلي والصوت والتوقيع.'],
  ['transfer', 'نقل تقدمي', 'تصدير واستيراد ملف التقدم.'],
  ['offline', 'الأوفلاين', 'تنزيل الموقع وتثبيت التطبيق.'],
  ['verify', 'تحقق من شهادة', 'تأكد من كود أي شهادة.'],
];

export default function AccountScreen(props: any) {
  const xp = props?.xp ?? 0;
  const streak = props?.streak ?? 0;
  const level = props?.level ?? 'A0';
  const done = props?.doneCount ?? props?.done?.length ?? 0;
  const total = props?.totalLessons ?? 0;
  const hw = props?.homeworkDone ?? props?.hwDone?.length ?? 0;
  const online = props?.online ?? (typeof navigator === 'undefined' ? true : navigator.onLine);
  const go = props?.onNavigate || props?.go;
  const [name, setName] = useState<string>(props?.name ?? '');
  const pct = total ? Math.min(100, (done / total) * 100) : 0;
  return (
    <section className="kn-screen">
      <div className="kn-wrap">
        <div className="kn-profile-layout">
          <aside className="kn-profile-card">
            <h2>ملفك التعليمي</h2>
            <img className="kn-avatar" src={props?.avatarSrc || BASE + '/reindeer_3d.png'} alt="غزال الرنة" />
            <h3>{props?.name || 'طالب مميز'} ⭐</h3>
            <span className="kn-level-badge">{level}</span>
            <div className="kn-progress" style={{ marginTop: 16 }}>
              <i style={{ width: (xp % 100) + '%' }} />
            </div>
            <p className="kn-ar"><b>XP {xp % 100} / 100</b></p>
            <div className="kn-profile-stats">
              <div className="kn-banner-stat"><b>🏆 {hw}</b><small>واجب</small></div>
              <div className="kn-banner-stat"><b>🔥 {streak}</b><small>أيام متتالية</small></div>
              <div className="kn-banner-stat"><b>✓ {done}</b><small>درس مكتمل</small></div>
            </div>
            <p className="kn-ar">أنت على الطريق الصحيح! واصل التقدم 👑</p>
          </aside>
          <div>
            <div className="kn-grid">
              <div className="kn-stat"><b>{xp}</b>XP</div>
              <div className="kn-stat"><b>{done}/{total}</b>درس منجز</div>
              <div className="kn-stat"><b>{streak}</b>يوم سلسلة</div>
              <div className="kn-stat"><b>{hw}</b>واجب منجز</div>
            </div>
            <br />
            <div className="kn-progress"><i style={{ width: pct + '%' }} /></div>
            <br />
            <div className="kn-card">
              <h3>اسمك للشهادة</h3>
              <span className="kn-inline-form">
                <input className="kn-input" type="text" value={name} placeholder="Your name"
                  onChange={(e) => setName(e.target.value)} />
                <button type="button" className="kn-btn kn-small"
                  onClick={() => props?.onSaveName?.(name.trim())}>احفظ</button>
              </span>
            </div>
            <div className="kn-card">
              <h3>الشهادة</h3>
              <p className="kn-ar">شهادة إتمام مستواك الحالي {level}.</p>
              <br />
              <button type="button" className="kn-btn" onClick={() => go?.('certificate')}>شوف الشهادة</button>
            </div>
            <div className="kn-card">
              <h3>الأوفلاين والتطبيق</h3>
              <p className="kn-ar">{online ? 'متصل بالنت' : 'أنت أوفلاين توا، والموقع يشتغل من النسخة المحفوظة.'}</p>
              <br />
              <div className="kn-actions" style={{ marginTop: 0 }}>
                <button type="button" className="kn-btn kn-mint" onClick={() => props?.onCacheOffline?.()}>نزّل الموقع للأوفلاين</button>
                <button type="button" className="kn-btn kn-ghost" onClick={() => props?.onInstall?.()}>ثبّت التطبيق</button>
              </div>
            </div>
            <div className="kn-linkgrid" style={{ marginBottom: 20 }}>
              {LINKS.map(([view, title, sub]) => (
                <button type="button" className="kn-linkcard" key={view} onClick={() => go?.(view)}>
                  <b>{title}</b><span>{sub}</span>
                </button>
              ))}
            </div>
            <div className="kn-card">
              <h3>بياناتك</h3>
              <p className="kn-ar">تقدمك محفوظ على جهازك بس، بلا حساب.</p>
              <br />
              <button type="button" className="kn-btn kn-ghost"
                onClick={() => { if (typeof window === 'undefined' || window.confirm('تمسح كل تقدمك؟')) props?.onReset?.(); }}>
                امسح تقدمي
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
