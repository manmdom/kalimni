'use client';
/**
 * SettingsScreen — port of kalimni_new settings() (~794) with transfer()
 * (~816) folded in as the «نقل تقدمي» card (no separate TransferScreen).
 * Props (all optional):
 *   dark?: boolean · sound?: boolean (true) · name?: string
 *   reminder?: string ('18:00') · goalMin?: number (10) · signatureSrc?: string
 *   xp?: number · doneCount?: number · prepDone?: number (transfer summary)
 *   transferFeedback?: { ok: boolean, text: string }
 *   onToggleDark?: (dark: boolean) => void · onToggleSound?: (sound: boolean) => void
 *   onSaveName?: (name: string) => void · onSaveReminder?: (time: string) => void
 *   onGoalChange?: (minutes: number) => void
 *   onSignature?: (file: File) => void · onClearSignature?: () => void
 *   onExport?: () => void · onImport?: (file: File) => void
 *   onNavigate?: (view: string) => void — transfer|offline|verify|licenses (alias: go)
 */
import { useState } from 'react';
import { BASE } from '../../../app/base';

const LINKS: [string, string, string][] = [
  ['transfer', 'نقل تقدمي', 'صدّر تقدمك ملف، ولا استورده من جهاز ثاني.'],
  ['offline', 'الأوفلاين', 'نزّل الموقع وثبّت التطبيق.'],
  ['verify', 'تحقق من شهادة', 'دخّل كود الشهادة وتأكد منه.'],
  ['licenses', 'الحقوق والمصادر', 'مصادر المحتوى والخطوط والفيديو.'],
];

function Toggle(props: any) {
  return (
    <div className="kn-toggle-row">
      <span><b>{props.title}</b><br /><span className="kn-ar">{props.sub}</span></span>
      <button type="button" role="switch" aria-checked={!!props.on} aria-label={props.title}
        className={'kn-switch' + (props.on ? ' kn-on' : '')}
        onClick={() => props.onChange?.(!props.on)}>
        <i />
      </button>
    </div>
  );
}

export default function SettingsScreen(props: any) {
  const [name, setName] = useState<string>(props?.name ?? '');
  const [reminder, setReminder] = useState<string>(props?.reminder || '18:00');
  const goal = props?.goalMin || 10;
  const go = props?.onNavigate || props?.go;
  return (
    <section className={'kn-screen' + (props?.dark ? ' kn-dark' : '')}>
      <div className="kn-wrap kn-wrap-760">
        <h2>الإعدادات</h2>
        <br />
        <div className="kn-card">
          <h3>الشكل والصوت</h3>
          <Toggle title="الوضع الليلي" sub="ألوان غامقة مريحة للعين في الليل."
            on={!!props?.dark} onChange={props?.onToggleDark} />
          <Toggle title="أصوات الصح والغلط" sub="صوت للصح وصوت مختلف للغلط."
            on={props?.sound !== false} onChange={props?.onToggleSound} />
        </div>
        <div className="kn-card">
          <h3>حسابي</h3>
          <div className="kn-toggle-row">
            <span>اسمك للشهادة</span>
            <span className="kn-inline-form">
              <input className="kn-input" type="text" value={name} placeholder="Your name"
                onChange={(e) => setName(e.target.value)} />
              <button type="button" className="kn-btn kn-small"
                onClick={() => props?.onSaveName?.(name.trim())}>احفظ</button>
            </span>
          </div>
          <div className="kn-toggle-row">
            <span>وقت التذكير اليومي</span>
            <span className="kn-inline-form">
              <input className="kn-time" type="time" value={reminder}
                onChange={(e) => setReminder(e.target.value)} />
              <button type="button" className="kn-btn kn-small"
                onClick={() => props?.onSaveReminder?.(reminder)}>احفظ</button>
            </span>
          </div>
          <div className="kn-toggle-row">
            <span>هدفك اليومي</span>
            <span className="kn-goalchips kn-start">
              {[5, 10, 20, 30].map((n) => (
                <button type="button" key={n} aria-pressed={goal === n}
                  className={'kn-chip' + (goal === n ? ' kn-on' : '')}
                  onClick={() => props?.onGoalChange?.(n)}>{n}</button>
              ))}
            </span>
          </div>
        </div>
        <div className="kn-card">
          <h3>توقيعك على الشهادة</h3>
          {props?.signatureSrc ? (
            <><img className="kn-signature-preview" src={props.signatureSrc} alt="توقيعك" /><br /></>
          ) : (
            <p className="kn-ar">ما عندكش توقيع مرفوع توا، الشهادة تستعمل التوقيع الافتراضي.</p>
          )}
          <br />
          <div className="kn-actions" style={{ marginTop: 0 }}>
            <label className="kn-btn kn-ghost kn-small">
              ارفع صورة توقيعك
              <input type="file" accept="image/*" className="kn-hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) props?.onSignature?.(f); }} />
            </label>
            {props?.signatureSrc ? (
              <button type="button" className="kn-btn kn-ghost kn-small"
                onClick={() => props?.onClearSignature?.()}>امسح التوقيع</button>
            ) : null}
          </div>
        </div>
        <div className="kn-card" id="kn-transfer">
          <h3>نقل تقدمي</h3>
          <p className="kn-ar">
            تقدمك محفوظ على جهازك بس. صدّره ملف باش تحفظه ولا تنقله لجهاز ثاني.
            {' '}{props?.xp ?? 0} XP · {props?.doneCount ?? 0} درس · {props?.prepDone ?? 0} درس إعدادي.
          </p>
          <br />
          <div className="kn-actions" style={{ marginTop: 0 }}>
            <button type="button" className="kn-btn" onClick={() => props?.onExport?.()}>
              نزّل ملف تقدمي
            </button>
            <label className="kn-btn kn-ghost">
              اختار ملف التقدم
              <input type="file" accept="application/json,.json" className="kn-hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) props?.onImport?.(f); }} />
            </label>
          </div>
          {props?.transferFeedback ? (
            <div className="kn-feed" role="status">
              <div className={'kn-react kn-pop ' + (props.transferFeedback.ok ? 'kn-good' : 'kn-bad')}>
                <img src={BASE + (props.transferFeedback.ok
                  ? '/mascot/reindeer_happy.png' : '/mascot/reindeer_encourage.png')} alt="" />
                <p>{props.transferFeedback.text}</p>
              </div>
            </div>
          ) : null}
        </div>
        <div className="kn-linkgrid">
          {LINKS.map(([view, title, sub]) => (
            <button type="button" className="kn-linkcard" key={view} onClick={() => go?.(view)}>
              <b>{title}</b><span>{sub}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
