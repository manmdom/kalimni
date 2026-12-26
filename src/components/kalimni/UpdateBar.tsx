'use client';
// In-app update notice. The site publishes version.json (generated at publish time from
// app-version.json); the app compares it with the versionCode it was built with and offers the
// new APK. Nothing here can break the app: every failure (no network, bad JSON, old WebView)
// is swallowed and the bar simply never appears.
import { useEffect, useState } from 'react';

const REMOTE = 'https://kalimni.pages.dev/version.json'; // the site lives on Pages; the old gh-pages copy is a redirect stub and 404s
const DISMISS_KEY = 'kalimni:update-dismissed';
const OWN = Number(process.env.NEXT_PUBLIC_KALIMNI_VERSION_CODE || 0);
const IS_APP = process.env.NEXT_PUBLIC_KALIMNI_APP === '1';

type Update = { versionCode: number; versionName: string; apk: string };

function openApk(url: string) {
  try {
    const n: any = (window as any).KalimniNative;
    if (n && typeof n.openExternal === 'function') { n.openExternal(url); return; }
  } catch {}
  try { window.open(url, '_system'); } catch {}
}

export default function UpdateBar() {
  const [update, setUpdate] = useState<Update | null>(null);

  useEffect(() => {
    if (!IS_APP || !OWN) return;
    let dead = false;

    const check = async () => {
      try {
        const res = await fetch(REMOTE + '?t=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const code = Number(data && data.versionCode);
        const apk = String((data && data.apk) || '');
        if (!code || !apk || code <= OWN) { if (!dead) setUpdate(null); return; }
        let dismissed = 0;
        try { dismissed = Number(localStorage.getItem(DISMISS_KEY) || 0); } catch {}
        if (dismissed >= code) { if (!dead) setUpdate(null); return; }
        if (!dead) setUpdate({ versionCode: code, versionName: String(data.versionName || ''), apk });
      } catch {
        // offline or blocked: no notice, no error
      }
    };

    check();
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', check);
    return () => {
      dead = true;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', check);
    };
  }, []);

  if (!update) return null;

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, String(update.versionCode)); } catch {}
    setUpdate(null);
  };

  return (
    <div
      dir="rtl"
      role="status"
      style={{
        position: 'fixed',
        insetInline: 10,
        bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))',
        zIndex: 9000,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        background: '#fff',
        color: '#182033',
        border: '1px solid #e9ebf2',
        borderRadius: 14,
        boxShadow: '0 10px 28px rgba(24,32,51,0.16)',
        padding: '10px 12px',
        font: '14px/1.6 system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
      }}
    >
      <span style={{ flex: 1 }}>
        <b style={{ display: 'block', fontSize: 14 }}>فيه تحديث جديد للتطبيق</b>
        <small style={{ color: '#6b6685', fontSize: 12 }}>
          النسخة {update.versionName || update.versionCode} جاهزة — نزّلها وثبّتها من المتصفح.
        </small>
      </span>
      <button
        onClick={() => openApk(update.apk)}
        style={{
          border: 0, borderRadius: 11, background: '#5145d8', color: '#fff',
          padding: '9px 14px', font: 'inherit', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
        }}
      >
        حدّث توا
      </button>
      <button
        onClick={dismiss}
        aria-label="لاحقاً"
        style={{
          border: 0, background: 'transparent', color: '#6b6685',
          padding: '9px 6px', font: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap',
        }}
      >
        لاحقاً
      </button>
    </div>
  );
}
