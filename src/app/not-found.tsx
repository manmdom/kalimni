import { BASE } from './base';

// GitHub Pages serves this file for any unknown path (it becomes /404.html), so the page has
// to stand on its own: the brand mark, the message, and one way back to the app.
export const metadata = { title: 'ما لقيناش الصفحة | كَلِّمْني', robots: { index: false } };

export default function NotFound() {
  return (
    <main data-nf="1" dir="rtl" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px', background: 'var(--bg)', color: 'var(--ink)' }}>
      <div style={{ textAlign: 'center', maxWidth: '420px' }}>
        <div style={{ width: '64px', height: '64px', margin: '0 auto', borderRadius: '20px', background: 'linear-gradient(145deg,#6459e6,#4438c3)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: '30px', fontWeight: 700, boxShadow: '0 8px 20px rgba(81,69,216,.28)' }}>ك</div>
        <p style={{ margin: '18px 0 0', fontSize: '12px', letterSpacing: '1px', color: 'var(--muted)', fontFamily: 'Inter, sans-serif' }}>404</p>
        <h1 style={{ margin: '6px 0 8px', fontSize: '23px', fontWeight: 700 }}>ما لقيناش الصفحة</h1>
        <p style={{ margin: '0 0 22px', fontSize: '13px', lineHeight: 1.9, color: 'var(--muted)' }}>
          يمكن الرابط قديم ولا مكتوب بالغلط. كل دروسك وتقدمك مازالوا في مكانهم.
        </p>
        <a href={BASE + '/'} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '46px', padding: '0 22px', borderRadius: '12px', background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: '13px', textDecoration: 'none' }}>
          ارجع للرئيسية
        </a>
      </div>
    </main>
  );
}
