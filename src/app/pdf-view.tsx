'use client';
import { useEffect, useRef, useState } from 'react';
import { BASE } from './base';
import { isNative, savePdfOffline, fileSrc, offlineLeft, refreshOffline } from './appkit';

// The PDF library (pdf.js 4.8) calls Promise.withResolvers, which only exists from Chrome 119.
// The WebView on the owner's phone is older, and the failure showed up as «ما قدرناش نفتحوا ملف
// الـPDF» with «Promise.withResolvers is not a function» underneath. The shipped build is the
// legacy one (it carries its own polyfills), and this shim is the second belt: it is installed at
// module scope, before the dynamic import below can run.
const installPromiseShims = () => {
  try {
    const P: any = Promise;
    if (P && typeof P.withResolvers !== 'function') {
      P.withResolvers = function withResolvers(this: any) {
        let resolve: any, reject: any;
        const promise = new P((res: any, rej: any) => { resolve = res; reject = rej; });
        return { promise, resolve, reject };
      };
    }
  } catch {}
  try {
    if (typeof (window as any).structuredClone !== 'function') {
      (window as any).structuredClone = (v: any) => {
        if (v === null || typeof v !== 'object') return v;
        try { return JSON.parse(JSON.stringify(v)); } catch { return v; }
      };
    }
  } catch {}
};
if (typeof window !== 'undefined') installPromiseShims();

// One viewer for both the /pdfviewer route and the in-app overlay. pdf.js is bundled in the
// app, so this never touches the network; a failure shows a card with retry and download
// instead of a blank screen.
export function PdfView({ file, title, onClose }: { file: string; title: string; onClose: () => void }) {
  const [status, setStatus] = useState('جاري تحميل الملف…');
  const [pages, setPages] = useState<{ n: number; w: number; h: number }[]>([]);
  const [saved, setSaved] = useState('');
  const [failed, setFailed] = useState('');
  const [attempt, setAttempt] = useState(0);
  const wrap = useRef<HTMLDivElement | null>(null);

  const nlog = (m: string) => {
    try { const n: any = (window as any).KalimniNative; if (n && n.log) n.log(m); } catch {}
    try { console.log('[KALIMNI] ' + m); } catch {}
  };

  useEffect(() => {
    if (!file) { setStatus('مافيش ملف محدد.'); return; }
    let dead = false;
    installPromiseShims();
    nlog('pdf open start ' + file);
    // A slow phone (or a big file) can take far longer than 9s to hand pdf.js the document: on a
    // 1-core machine the first render alone took 15s, and the old 9s watchdog put the error card
    // in front of a PDF that was about to draw. The timeout only has to catch a real stall.
    const watchdog = setTimeout(() => {
      if (dead) return;
      nlog('pdf open timeout after 30s');
      setStatus(''); setFailed('خد وقت أكثر من اللازم. جرّب «عاود المحاولة».');
    }, 30000);
    (async () => {
      try {
        const mod: any = await (new Function('u', 'return import(u)') as any)(BASE + '/pdfjs/pdf.min.mjs');
        nlog('pdfjs module ready');
        const pdfjs = mod.default || mod;
        pdfjs.GlobalWorkerOptions.workerSrc = BASE + '/pdfjs/pdf.worker.min.mjs';
        // disableFontFace: pdf.js draws the embedded fonts as canvas paths instead of FontFace
        // families. With FontFace, the page's own 20 webfonts make Chromium's canvas fall back
        // to a system font and every glyph comes out unjoined and in the wrong place (Latin too).
        const doc: any = await pdfjs.getDocument({ url: fileSrc(file), disableFontFace: true }).promise;
        if (dead) return;
        clearTimeout(watchdog);
        nlog('pdf open ok pages=' + doc.numPages);
        setStatus('');
        const out: { n: number; w: number; h: number }[] = [];
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          const vp = page.getViewport({ scale: 1 });
          out.push({ n, w: vp.width, h: vp.height });
        }
        setPages(out);
        await new Promise((r) => setTimeout(r, 30));
        for (const p of out) {
          if (dead || !wrap.current) return;
          const host = wrap.current.querySelector('[data-page="' + p.n + '"]') as HTMLElement | null;
          if (!host) continue;
          const page = await doc.getPage(p.n);
          const width = Math.min(host.clientWidth || 360, 900);
          const scale = width / page.getViewport({ scale: 1 }).width;
          const vp = page.getViewport({ scale: scale * (window.devicePixelRatio || 1) });
          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(vp.width);
          canvas.height = Math.floor(vp.height);
          canvas.style.width = '100%';
          canvas.style.height = 'auto';
          host.innerHTML = '';
          host.appendChild(canvas);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        }
      } catch (e: any) {
        clearTimeout(watchdog);
        const why = e && e.message ? e.message : 'خطأ';
        nlog('pdf open failed ' + why);
        if (!dead) { setStatus(''); setFailed(why); }
      }
    })();
    return () => { dead = true; clearTimeout(watchdog); };
  }, [file, attempt]);

  const save = async () => {
    if (!file) return;
    const id = (file.split('/').pop() || 'lesson').replace(/\.pdf$/, '');
    if (isNative()) {
      await refreshOffline();
      if (offlineLeft() <= 0) { setSaved('وصلت للحد الأقصى من التحميلات من غير نت. امسح ملف من «المحمّل» وعاود جرّب.'); return; }
      try {
        await savePdfOffline(file, id, title);
        setSaved('حفظناه في مساحة التطبيق — وتقدر تفتحه من «المحمّل» من غير نت.');
      } catch (e: any) {
        setSaved('ما قدرناش نحفظوه: ' + (e && e.message ? e.message : 'خطأ'));
      }
      return;
    }
    const a = document.createElement('a');
    a.href = file;
    a.download = id + '.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setSaved('حمّلنا الملف على جهازك.');
  };

  return (
    <div className="pdfview">
      <header className="pdfview-bar">
        <button className="text-button" onClick={onClose}>رجوع</button>
        <b>{title}</b>
        <button className="primary-btn pdfview-save" onClick={save}>تحميل</button>
      </header>
      {saved && <p className="pdfview-note">{saved}</p>}
      {status && <p className="pdfview-status">{status}</p>}
      {failed && <div className="pdfview-fail" role="alert">
        <b>ما قدرناش نفتحوا ملف الـPDF.</b>
        <p>{failed}</p>
        <div className="pdfview-fail-actions">
          <button className="primary-btn" onClick={() => { setFailed(''); setStatus('جاري تحميل الملف…'); setAttempt(attempt + 1); }}>عاود المحاولة</button>
          <button className="text-button" onClick={save}>حمّل الملف</button>
          <button className="text-button" onClick={onClose}>رجوع</button>
        </div>
      </div>}
      <div className="pdfview-pages" ref={wrap}>
        {pages.map((p) => (
          <div className="pdfview-page" data-page={p.n} key={p.n} style={{ aspectRatio: p.w + ' / ' + p.h }} />
        ))}
      </div>
    </div>
  );
}
