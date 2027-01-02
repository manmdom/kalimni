'use client';
/**
 * PdfScreen — port of kalimni_new pdfView() (~836).
 * Props (all optional):
 *   id?: string ('a0-01', sanitised to [a-z0-9-]) · title?: string
 *   src?: string (default BASE + '/pdf/<id>.pdf')
 *   onNavigate?: (view: string) => void — 'path' (alias: go)
 *   onBack?: () => void — overrides the back navigation when given
 */
import { BASE } from '../../../app/base';

export default function PdfScreen(props: any) {
  const safe = String(props?.id || 'a0-01').replace(/[^a-z0-9-]/gi, '') || 'a0-01';
  const src = props?.src || BASE + '/pdf/' + safe + '.pdf';
  const go = props?.onNavigate || props?.go;
  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-900">
        <button type="button" className="kn-btn kn-ghost kn-small"
          onClick={() => (props?.onBack ? props.onBack() : go?.('path'))}>
          رجوع للمسار
        </button>
        <br /><br />
        <h2>{props?.title || 'PDF الدرس ' + safe.toUpperCase()}</h2>
        <br />
        <iframe className="kn-pdfview" src={src} title="PDF الدرس" />
        <br /><br />
        <a className="kn-btn kn-ghost" href={src} target="_blank" rel="noopener">
          افتحه في صفحة جديدة
        </a>
      </div>
    </section>
  );
}
