'use client';
import { useEffect, useRef, useState } from 'react';
import { BASE } from '../base';
import { isNative, savePdfOffline, fileSrc, offlineLeft } from '../appkit';

type Doc = { numPages: number };

export default function PdfViewer() {
  const [src, setSrc] = useState('');
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('جاري تحميل الملف…');
  const [pages, setPages] = useState<{ n: number; w: number; h: number }[]>([]);
  const [saved, setSaved] = useState('');
  const wrap = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const f = q.get('f') || '';
    setTitle(q.get('t') || 'الدرس');
    if (!f) { setStatus('ماكو ملف محدد.'); return; }
    setSrc(f);
    let dead = false;
    (async () => {
      try {
        const mod: any = await (new Function('u', 'return import(u)') as any)(BASE + '/pdfjs/pdf.min.mjs');
        const pdfjs = mod.default || mod;
        pdfjs.GlobalWorkerOptions.workerSrc = BASE + '/pdfjs/pdf.worker.min.mjs';
        const doc: any = await pdfjs.getDocument({ url: fileSrc(f) }).promise;
        if (dead) return;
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
        if (!dead) setStatus('ما قدرناش نفتح الملف: ' + (e && e.message ? e.message : 'خطأ'));
      }
    })();
    return () => { dead = true; };
  }, []);

  const save = async () => {
    if (!src) return;
    const id = (src.split('/').pop() || 'lesson').replace(/\.pdf$/, '');
    if (isNative()) {
      if (offlineLeft() <= 0) { setSaved('وصلت للحد الأقصى للتحميلات الأوفلاين. امسح واحد من «المحمّل» وجرّب تاني.'); return; }
      try {
        await savePdfOffline(src, id, title);
        setSaved('تم الحفظ في مساحة التطبيق — يبقى متاح بلا نت من «المحمّل».');
      } catch (e: any) {
        setSaved('ما قدرناش نحفظوه: ' + (e && e.message ? e.message : 'خطأ'));
      }
      return;
    }
    const a = document.createElement('a');
    a.href = src;
    a.download = id + '.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setSaved('نزّلنا الملف على جهازك.');
  };

  return (
    <div className="pdfview">
      <header className="pdfview-bar">
        <button className="text-button" onClick={() => history.length > 1 ? history.back() : (location.href = BASE + '/')}>رجوع</button>
        <b>{title}</b>
        <button className="primary-btn pdfview-save" onClick={save}>تحميل</button>
      </header>
      {saved && <p className="pdfview-note">{saved}</p>}
      {status && <p className="pdfview-status">{status}</p>}
      <div className="pdfview-pages" ref={wrap}>
        {pages.map((p) => (
          <div className="pdfview-page" data-page={p.n} key={p.n} style={{ aspectRatio: p.w + ' / ' + p.h }} />
        ))}
      </div>
    </div>
  );
}
