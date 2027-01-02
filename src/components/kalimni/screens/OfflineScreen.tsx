'use client';
/**
 * OfflineScreen — port of kalimni_new offline() (~784).
 * Props (all optional):
 *   online?: boolean (navigator.onLine, live-updated)
 *   cacheStatus?: string — overrides the auto cache-storage probe text
 *   onCacheOffline?: () => void | Promise<void> — «نزّل الموقع للأوفلاين»
 *   onInstall?: () => void — «ثبّت التطبيق»
 */
import { useEffect, useState } from 'react';

export default function OfflineScreen(props: any) {
  const [online, setOnline] = useState<boolean>(
    props?.online ?? (typeof navigator === 'undefined' ? true : navigator.onLine),
  );
  const [status, setStatus] = useState<string>(props?.cacheStatus ?? 'نشوفو في النسخة المحفوظة…');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (props?.online !== undefined) { setOnline(props.online); return; }
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, [props?.online]);

  useEffect(() => {
    if (props?.cacheStatus || typeof window === 'undefined' || !('caches' in window)) return;
    let live = true;
    caches.keys().then((ks) => {
      if (!live) return;
      setStatus(ks.length
        ? 'في نسخة محفوظة على جهازك (' + ks.join('، ') + '). تقدر تتعلم بلا نت.'
        : 'ما فيش نسخة محفوظة لعند توا، اضغط الزر اللي تحت باش تنزلها.');
    }).catch(() => { if (live) setStatus('ما قدرناش نشوفو النسخة المحفوظة توا.'); });
    return () => { live = false; };
  }, [props?.cacheStatus]);

  async function cacheOffline() {
    if (!props?.onCacheOffline || busy) return;
    setBusy(true);
    try { await props.onCacheOffline(); } finally { setBusy(false); }
  }

  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-760">
        <h2>الأوفلاين والتطبيق</h2>
        <p className="kn-body">
          {online ? 'انت متصل بالنت توا.' : 'انت أوفلاين توا، والموقع يخدم من النسخة المحفوظة على جهازك.'}
        </p>
        <br />
        <div className="kn-card">
          <h3>حالة النسخة المحفوظة</h3>
          <p className="kn-ar" role="status">{props?.cacheStatus ?? status}</p>
          <br />
          <div className="kn-actions" style={{ marginTop: 0 }}>
            <button type="button" className="kn-btn kn-mint" disabled={busy} onClick={cacheOffline}>
              {busy ? 'ينزّل…' : 'نزّل الموقع للأوفلاين'}
            </button>
            <button type="button" className="kn-btn kn-ghost" onClick={() => props?.onInstall?.()}>
              ثبّت التطبيق
            </button>
          </div>
        </div>
        <div className="kn-card">
          <h3>شن ينحفظ؟</h3>
          <p className="kn-ar">
            الصفحة الرئيسية والدروس وبيانات الإعدادي والخط والشخصية ينحفظو طول.
            الصوت والـPDF وصور الإعدادي ينحفظو أول مرة تفتحهم، باش ما نعبوش جهازك مرة وحدة.
          </p>
        </div>
      </div>
    </section>
  );
}
